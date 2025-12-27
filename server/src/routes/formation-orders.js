// server/src/routes/formation-orders.js
import express from 'express';
import pool from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { sendMail } from '../utils/emailService.js';

const router = express.Router();

// Generate unique order reference
function generateOrderReference() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `FRM-${timestamp}-${random}`;
}

// Ensure formation_orders table exists
const ensureFormationOrdersTable = async () => {
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS formation_orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        training_id INTEGER REFERENCES trainings(id) ON DELETE SET NULL,
        order_reference VARCHAR(32) UNIQUE NOT NULL,
        training_title VARCHAR(255),
        quantity INTEGER DEFAULT 1,
        unit_price NUMERIC(10,2),
        total_amount NUMERIC(10,2) NOT NULL,
        payment_method VARCHAR(20) CHECK (payment_method IN ('card', 'transfer')),
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
        billing_address TEXT,
        billing_city VARCHAR(100),
        billing_zip VARCHAR(20),
        mode VARCHAR(20),
        duration_days INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        activated_at TIMESTAMP,
        activated_by INTEGER REFERENCES users(id)
      )
    `);
    } catch (err) {
        console.warn('ensureFormationOrdersTable error:', err.message);
    }
};

// Initialize table on module load
ensureFormationOrdersTable();

/* -------------------- USER ROUTES -------------------- */

// POST /api/formation-orders - Create a new formation order
router.post('/', authenticate, async (req, res) => {
    const client = await pool.connect();
    try {
        const userId = req.user.id;
        const { items, paymentMethod, billingAddress, billingCity, billingZip } = req.body;

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'No items in order' });
        }

        if (!paymentMethod || !['card', 'transfer'].includes(paymentMethod)) {
            return res.status(400).json({ error: 'Invalid payment method' });
        }

        await client.query('BEGIN');

        const createdOrders = [];
        let totalAmount = 0;

        // Create an order for each item in the cart
        for (const item of items) {
            const orderReference = generateOrderReference();
            const quantity = item.quantity || 1;
            const unitPrice = parseFloat(item.price) || 0;
            let itemTotal = 0;

            if (item.mode === 'intra') {
                const duration = item.duration_days || 1;
                itemTotal = unitPrice * duration;
            } else {
                itemTotal = unitPrice * quantity;
            }

            totalAmount += itemTotal;

            const result = await client.query(
                `INSERT INTO formation_orders 
         (user_id, training_id, order_reference, training_title, quantity, unit_price, total_amount, 
          payment_method, status, billing_address, billing_city, billing_zip, mode, duration_days)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING *`,
                [
                    userId,
                    item.id,
                    orderReference,
                    item.title,
                    quantity,
                    unitPrice,
                    itemTotal,
                    paymentMethod,
                    paymentMethod === 'card' ? 'paid' : 'pending', // Card = instant, Transfer = pending
                    billingAddress,
                    billingCity,
                    billingZip,
                    item.mode || 'single',
                    item.duration_days || null
                ]
            );

            createdOrders.push(result.rows[0]);
        }

        await client.query('COMMIT');

        // Get user info for email
        const userRes = await pool.query(
            'SELECT email, first_name, last_name FROM users WHERE id = $1',
            [userId]
        );
        const user = userRes.rows[0];

        // Send appropriate email based on payment method
        if (paymentMethod === 'card') {
            // Card payment confirmation email
            const itemsList = createdOrders.map(o =>
                `<li><strong>${o.training_title}</strong> - ${parseFloat(o.total_amount).toFixed(2)} DT</li>`
            ).join('');

            await sendMail({
                to: user.email,
                subject: 'Confirmation de votre achat - AL-IDHAFA',
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center; color: white; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0;">AL-IDHAFA</h1>
              <p style="margin: 5px 0 0 0;">Confirmation de paiement</p>
            </div>
            <div style="background: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
              <p style="color: #333; font-size: 16px;">Bonjour ${user.first_name} ${user.last_name},</p>
              <p style="color: #666; font-size: 14px;">
                Votre paiement a été confirmé avec succès ! Vos formations sont maintenant accessibles.
              </p>
              <div style="background: white; border: 2px solid #16A34A; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <h3 style="color: #16A34A; margin: 0 0 15px 0;">✓ Formations achetées</h3>
                <ul style="color: #333; padding-left: 20px; margin: 0;">
                  ${itemsList}
                </ul>
                <p style="color: #333; font-weight: bold; margin: 15px 0 0 0;">
                  Total: ${totalAmount.toFixed(2)} DT
                </p>
              </div>
              <p style="color: #666; font-size: 14px;">
                Accédez à vos formations depuis votre espace "Mes Formations" dans votre profil.
              </p>
              <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
              <p style="color: #999; font-size: 11px; text-align: center;">
                © 2025 AL-IDHAFA. Tous droits réservés.
              </p>
            </div>
          </div>
        `
            });
        } else {
            // Bank transfer instructions email
            const itemsList = createdOrders.map(o =>
                `<li><strong>${o.training_title}</strong> - ${parseFloat(o.total_amount).toFixed(2)} DT (Réf: ${o.order_reference})</li>`
            ).join('');

            const orderRefs = createdOrders.map(o => o.order_reference).join(', ');

            await sendMail({
                to: user.email,
                subject: 'Instructions de virement bancaire - AL-IDHAFA',
                html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center; color: white; border-radius: 8px 8px 0 0;">
              <h1 style="margin: 0;">AL-IDHAFA</h1>
              <p style="margin: 5px 0 0 0;">Instructions de paiement</p>
            </div>
            <div style="background: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
              <p style="color: #333; font-size: 16px;">Bonjour ${user.first_name} ${user.last_name},</p>
              <p style="color: #666; font-size: 14px;">
                Merci pour votre commande ! Pour finaliser votre achat, veuillez effectuer un virement bancaire avec les informations suivantes:
              </p>
              
              <div style="background: #E0F2FE; border: 2px solid #0284C7; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <h3 style="color: #0284C7; margin: 0 0 15px 0;">📋 Informations de virement</h3>
                <table style="width: 100%; color: #333;">
                  <tr><td style="padding: 5px 0;"><strong>Bénéficiaire:</strong></td><td>Société AL-IDHAFA</td></tr>
                  <tr><td style="padding: 5px 0;"><strong>Banque:</strong></td><td>BIAT</td></tr>
                  <tr><td style="padding: 5px 0;"><strong>RIB:</strong></td><td style="font-family: monospace; font-size: 14px;">08 066 0220210005811 60</td></tr>
                  <tr><td style="padding: 5px 0;"><strong>Montant:</strong></td><td style="font-weight: bold; color: #0284C7;">${totalAmount.toFixed(2)} DT</td></tr>
                </table>
              </div>

              <div style="background: #FEF3C7; border: 2px solid #F59E0B; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <h3 style="color: #B45309; margin: 0 0 10px 0;">⚠️ Important</h3>
                <p style="color: #92400E; margin: 0; font-size: 14px;">
                  <strong>Veuillez inclure la/les référence(s) suivante(s) dans le motif du virement:</strong>
                </p>
                <p style="font-family: monospace; font-size: 16px; color: #B45309; background: white; padding: 10px; border-radius: 4px; margin: 10px 0 0 0; text-align: center;">
                  ${orderRefs}
                </p>
              </div>

              <div style="background: white; padding: 15px; margin: 20px 0; border-radius: 8px; border: 1px solid #ddd;">
                <h4 style="color: #333; margin: 0 0 10px 0;">Formations commandées:</h4>
                <ul style="color: #666; padding-left: 20px; margin: 0;">
                  ${itemsList}
                </ul>
              </div>

              <p style="color: #666; font-size: 14px;">
                Une fois le virement reçu, nous activerons vos formations et vous enverrons un email de confirmation.
              </p>
              
              <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
              <p style="color: #999; font-size: 11px; text-align: center;">
                © 2025 AL-IDHAFA. Tous droits réservés.
              </p>
            </div>
          </div>
        `
            });
        }

        res.json({
            success: true,
            orders: createdOrders,
            message: paymentMethod === 'card'
                ? 'Paiement confirmé ! Vos formations sont accessibles.'
                : 'Commande enregistrée. Instructions de virement envoyées par email.'
        });

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Create formation order error:', err);
        res.status(500).json({ error: 'Failed to create order', details: err.message });
    } finally {
        client.release();
    }
});

// GET /api/formation-orders/my-orders - Get user's own orders
router.get('/my-orders', authenticate, async (req, res) => {
    try {
        const userId = req.user.id;
        const { status } = req.query;

        let query = `
      SELECT fo.*, t.image_url, t.description as training_description
      FROM formation_orders fo
      LEFT JOIN trainings t ON fo.training_id = t.id
      WHERE fo.user_id = $1
    `;
        const params = [userId];

        if (status) {
            query += ` AND fo.status = $2`;
            params.push(status);
        }

        query += ` ORDER BY fo.created_at DESC`;

        const result = await pool.query(query, params);

        res.json({ orders: result.rows });
    } catch (err) {
        console.error('Get my formation orders error:', err);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

export default router;
