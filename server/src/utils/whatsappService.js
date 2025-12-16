// SMS OTP Service using Twilio
import twilio from 'twilio';
import pool from '../config/database.js';

// Initialize Twilio client
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_WHATSAPP_NUMBER?.replace('whatsapp:', '');

let client = null;
try {
    if (accountSid && authToken) {
        client = twilio(accountSid, authToken);
        console.log('✅ Twilio client initialized for SMS OTP');
    } else {
        console.warn('⚠️ Twilio credentials not set. SMS OTP will not work.');
    }
} catch (error) {
    console.error('❌ Failed to initialize Twilio client:', error.message);
}

// Generate 6-digit OTP
export const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Ensure sms_otp table exists
const ensureOTPTable = async () => {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS sms_otp (
      id SERIAL PRIMARY KEY,
      phone VARCHAR(20) NOT NULL,
      otp VARCHAR(6) NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      verified BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
};

// Send OTP via SMS
export const sendWhatsAppOTP = async (phoneNumber) => {
    if (!client) {
        throw new Error('Twilio n\'est pas configuré. Veuillez contacter l\'administrateur.');
    }

    // Normalize phone number (ensure it starts with +)
    let normalizedPhone = phoneNumber.replace(/\s+/g, '').replace(/-/g, '');
    if (!normalizedPhone.startsWith('+')) {
        // Assume Tunisia if no country code
        if (normalizedPhone.startsWith('216')) {
            normalizedPhone = '+' + normalizedPhone;
        } else {
            normalizedPhone = '+216' + normalizedPhone;
        }
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Store OTP in database
    await ensureOTPTable();

    // Delete any existing OTP for this phone
    await pool.query('DELETE FROM sms_otp WHERE phone = $1', [normalizedPhone]);

    // Insert new OTP
    await pool.query(
        'INSERT INTO sms_otp (phone, otp, expires_at) VALUES ($1, $2, $3)',
        [normalizedPhone, otp, expiresAt]
    );

    // Send SMS message
    try {
        const message = await client.messages.create({
            from: twilioPhoneNumber,
            to: normalizedPhone,
            body: `Votre code de vérification AL-IDHAFA est: ${otp}. Ce code expire dans 5 minutes.`
        });

        console.log(`[SMS OTP] Sent to ${normalizedPhone}, MessageSID: ${message.sid}`);

        return {
            success: true,
            message: 'Code envoyé par SMS',
            phone: normalizedPhone,
            messageSid: message.sid
        };
    } catch (error) {
        console.error('[SMS OTP] Send error:', error);

        // Clean up the stored OTP since send failed
        await pool.query('DELETE FROM sms_otp WHERE phone = $1', [normalizedPhone]);

        if (error.code === 21211) {
            throw new Error('Numéro de téléphone invalide');
        } else if (error.code === 21608) {
            throw new Error('Impossible d\'envoyer le SMS à ce numéro');
        } else if (error.code === 21614) {
            throw new Error('Ce numéro n\'est pas un numéro mobile valide');
        }

        throw new Error(`Erreur d'envoi SMS: ${error.message}`);
    }
};

// Verify OTP
export const verifyWhatsAppOTP = async (phoneNumber, otp) => {
    await ensureOTPTable();

    // Normalize phone number
    let normalizedPhone = phoneNumber.replace(/\s+/g, '').replace(/-/g, '');
    if (!normalizedPhone.startsWith('+')) {
        if (normalizedPhone.startsWith('216')) {
            normalizedPhone = '+' + normalizedPhone;
        } else {
            normalizedPhone = '+216' + normalizedPhone;
        }
    }

    // Find the OTP record
    const result = await pool.query(
        `SELECT * FROM sms_otp 
     WHERE phone = $1 AND otp = $2 AND verified = FALSE
     ORDER BY created_at DESC LIMIT 1`,
        [normalizedPhone, otp]
    );

    if (result.rows.length === 0) {
        return {
            success: false,
            message: 'Code invalide ou déjà utilisé'
        };
    }

    const otpRecord = result.rows[0];

    // Check expiration
    if (new Date() > new Date(otpRecord.expires_at)) {
        // Delete expired OTP
        await pool.query('DELETE FROM sms_otp WHERE id = $1', [otpRecord.id]);
        return {
            success: false,
            message: 'Code expiré. Veuillez demander un nouveau code.'
        };
    }

    // Mark as verified
    await pool.query('UPDATE sms_otp SET verified = TRUE WHERE id = $1', [otpRecord.id]);

    console.log(`[SMS OTP] Verified successfully for ${normalizedPhone}`);

    return {
        success: true,
        message: 'Numéro vérifié avec succès',
        phone: normalizedPhone
    };
};

// Clear OTP after registration
export const clearWhatsAppOTP = async (phoneNumber) => {
    let normalizedPhone = phoneNumber.replace(/\s+/g, '').replace(/-/g, '');
    if (!normalizedPhone.startsWith('+')) {
        if (normalizedPhone.startsWith('216')) {
            normalizedPhone = '+' + normalizedPhone;
        } else {
            normalizedPhone = '+216' + normalizedPhone;
        }
    }

    await pool.query('DELETE FROM sms_otp WHERE phone = $1', [normalizedPhone]);
};

export default {
    generateOTP,
    sendWhatsAppOTP,
    verifyWhatsAppOTP,
    clearWhatsAppOTP
};
