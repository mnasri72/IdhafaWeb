/**
 * Send a custom email (for order confirmation, RIB, etc)
 * @param {object} mailOptions - { to, subject, html, text }
 */
export async function sendMail(mailOptions) {
  if (!mailOptions.to || !mailOptions.subject || (!mailOptions.html && !mailOptions.text)) {
    throw new Error('Missing required mail options');
  }
  const fullOptions = {
    from: process.env.EMAIL_USER,
    ...mailOptions
  };
  const info = await transporter.sendMail(fullOptions);
  console.log(`✅ Custom email sent to ${mailOptions.to} (Message ID: ${info.messageId})`);
  return info;
}
import nodemailer from 'nodemailer';
import pool from '../config/database.js';

// Configure email transporter (using environment variables)
// NOTE: This transporter connects to your email provider (Gmail, Mailtrap, etc.)
// If you see 500 errors with email sending, check:
// 1. EMAIL_USER and EMAIL_PASSWORD in .env file
// 2. For Gmail: Use an "App Password" (2FA required), not your regular password
// 3. SMTP host/port settings match your email provider
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: process.env.EMAIL_SECURE === 'true', // true for port 465 (SSL), false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  },
  tls: {
    rejectUnauthorized: false // Allow self-signed certificates (OVH sometimes needs this)
  }
});

// Verify transporter configuration on startup (but don't block server)
transporter.verify((error, success) => {
  if (error) {
    console.warn('⚠️  Email transporter verification failed:', error.message);
    console.warn('⚠️  Email sending may not work. Check EMAIL_USER and EMAIL_PASSWORD in .env');
  } else {
    console.log('✅ Email transporter verified successfully');
  }
});

/**
 * Generate a random 6-digit verification code
 */
function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Stores code in database with 15-minute expiration
 * @param {string} email
 * @param {string} type - 'registration' or 'password_reset'
 */
export async function sendVerificationCode(email, type = 'registration') {
  try {
    // Validation 1: Check if transporter is properly configured
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
      const errorMsg = 'Email service not configured: missing EMAIL_USER or EMAIL_PASSWORD in .env file';
      console.error('❌ ' + errorMsg);
      throw new Error(errorMsg);
    }

    // Generate code and expiration time
    const code = generateVerificationCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

    console.log(`📧 Sending ${type} verification code to ${email}`);

    // Clear any existing codes for this email and type
    await pool.query('DELETE FROM email_verifications WHERE email = $1 AND type = $2', [email, type]);

    // Store code in database
    await pool.query(
      `INSERT INTO email_verifications (email, code, expires_at, type) 
       VALUES ($1, $2, $3, $4)`,
      [email, code, expiresAt, type]
    );

    // Email content
    const isReset = type === 'password_reset';
    const subject = isReset ? 'Réinitialisation de votre mot de passe AL-IDHAFA' : 'Votre code de vérification AL-IDHAFA';
    const actionText = isReset ? 'la réinitialisation de votre mot de passe' : 'votre inscription';
    const introText = isReset ? 'Veuillez utiliser le code ci-dessous pour réinitialiser votre mot de passe.' : 'Veuillez utiliser le code ci-dessous pour finaliser votre inscription.';

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; text-align: center; color: white; border-radius: 8px 8px 0 0;">
            <h1 style="margin: 0;">AL-IDHAFA</h1>
            <p style="margin: 5px 0 0 0;">Plateforme de Formation et Networking</p>
          </div>
          <div style="background: #f5f5f5; padding: 30px; border-radius: 0 0 8px 8px;">
            <p style="color: #333; font-size: 16px; margin-bottom: 20px;">Bonjour,</p>
            <p style="color: #666; font-size: 14px; margin-bottom: 20px;">
              Vous avez demandé un code de vérification pour ${actionText} sur AL-IDHAFA. 
              ${introText}
            </p>
            <div style="background: white; border: 2px solid #667eea; padding: 20px; text-align: center; margin: 20px 0; border-radius: 8px;">
              <p style="margin: 0; color: #666; font-size: 12px;">Votre code de vérification</p>
              <p style="margin: 10px 0 0 0; color: #667eea; font-size: 32px; font-weight: bold; letter-spacing: 3px;">${code}</p>
            </div>
            <p style="color: #999; font-size: 12px; margin: 20px 0; text-align: center;">
              Ce code expire dans 15 minutes
            </p>
            <p style="color: #666; font-size: 13px; margin: 20px 0;">
              Si vous n'avez pas demandé ce code, ignorez cet email.
            </p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
            <p style="color: #999; font-size: 11px; text-align: center; margin: 0;">
              © 2025 AL-IDHAFA. Tous droits réservés.
            </p>
          </div>
        </div>
      `,
      text: `
        Bonjour,

        Vous avez demandé un code de vérification pour ${actionText} sur AL-IDHAFA.
        Votre code de vérification: ${code}

        Ce code expire dans 15 minutes.

        Si vous n'avez pas demandé ce code, ignorez cet email.

        © 2025 AL-IDHAFA
      `
    };

    // Send email - this is where SMTP errors will occur
    const info = await transporter.sendMail(mailOptions);

    console.log(`✅ Verification code email sent successfully to ${email} (Message ID: ${info.messageId})`);

    return {
      success: true,
      message: 'Code de vérification envoyé avec succès'
    };
  } catch (error) {
    // Log specific error information to help debug SMTP issues
    console.error('❌ Error sending verification code:');
    console.error('   Error message:', error.message);
    console.error('   Error code:', error.code);

    // Check for common SMTP errors
    if (error.code === 'EAUTH') {
      console.error('   CAUSE: Authentication failed - check EMAIL_USER and EMAIL_PASSWORD in .env');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('   CAUSE: Cannot connect to SMTP host - check EMAIL_HOST and EMAIL_PORT in .env');
    } else if (error.code === 'ETIMEDOUT') {
      console.error('   CAUSE: Connection timeout - SMTP server may be down or unreachable');
    }

    throw new Error(`Erreur lors de l'envoi du code de vérification: ${error.message}`);
  }
}

/**
 * Verify the code submitted by user
 * Checks code validity, expiration, and attempt limit
 */
export async function verifyCode(email, code, type = 'registration') {
  try {
    // Find the verification record
    const result = await pool.query(
      `SELECT * FROM email_verifications 
       WHERE email = $1 AND code = $2 AND type = $3`,
      [email, code, type]
    );

    if (result.rows.length === 0) {
      // Increment attempt counter for wrong code
      await pool.query(
        `UPDATE email_verifications 
         SET attempts = attempts + 1 
         WHERE email = $1 AND type = $2`,
        [email, type]
      );

      return {
        success: false,
        message: 'Code invalide'
      };
    }

    const verification = result.rows[0];

    // Check if code has expired
    if (new Date() > new Date(verification.expires_at)) {
      await pool.query(
        'DELETE FROM email_verifications WHERE id = $1',
        [verification.id]
      );

      return {
        success: false,
        message: 'Code expiré. Veuillez demander un nouveau code'
      };
    }

    // Check attempt limit
    if (verification.attempts >= verification.max_attempts) {
      await pool.query(
        'DELETE FROM email_verifications WHERE id = $1',
        [verification.id]
      );

      return {
        success: false,
        message: 'Trop de tentatives. Veuillez demander un nouveau code'
      };
    }

    // Code is valid - delete the verification record
    await pool.query(
      'DELETE FROM email_verifications WHERE id = $1',
      [verification.id]
    );

    return {
      success: true,
      message: 'Email vérifié avec succès'
    };
  } catch (error) {
    console.error('Error verifying code:', error);
    throw new Error('Erreur lors de la vérification du code');
  }
}

/**
 * Check if a code is still valid (without consuming it)
 * Used to check remaining attempts
 */
export async function getVerificationStatus(email) {
  try {
    const result = await pool.query(
      `SELECT attempts, max_attempts, expires_at FROM email_verifications 
       WHERE email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return {
        exists: false
      };
    }

    const verification = result.rows[0];
    const isExpired = new Date() > new Date(verification.expires_at);

    return {
      exists: true,
      attemptsLeft: verification.max_attempts - verification.attempts,
      isExpired,
      expiresAt: verification.expires_at
    };
  } catch (error) {
    console.error('Error getting verification status:', error);
    return {
      exists: false,
      error: 'Erreur lors de la vérification'
    };
  }
}

/**
 * Clear verification code for an email
 */
export async function clearVerification(email, type = 'registration') {
  try {
    await pool.query('DELETE FROM email_verifications WHERE email = $1 AND type = $2', [email, type]);
    return { success: true };
  } catch (error) {
    console.error('Error clearing verification:', error);
    return { success: false, error: error.message };
  }
}
