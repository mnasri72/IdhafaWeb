import cron from 'node-cron';
import pool from '../config/database.js';
import { createNotification } from './notifications.js';
import {
  sendProfileReminderEmail,
  sendMissionAlertEmail,
  sendFormationReminderEmail,
  sendNewTrainersEmail
} from './emailService.js';

// ============================================================
// Job 1: Profile Completion Reminders
// Runs every day at 9:00 AM — sends to users whose profile is incomplete
// Cooldown: 5 days between reminders per user
// ============================================================
async function runProfileReminders() {
  console.log('📧 [Scheduler] Running profile completion reminders...');
  let sentCount = 0;

  try {
    // --- TRAINERS ---
    const trainers = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.phone,
             t.bio, t.photo_url, t.specialties, t.years_experience, t.hourly_rate, t.city
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'profile_incomplete'
            AND sent_at > NOW() - INTERVAL '5 days'
        )
    `);

    for (const t of trainers.rows) {
      const missingFields = [];
      if (!t.first_name) missingFields.push('Prénom');
      if (!t.last_name) missingFields.push('Nom');
      if (!t.phone) missingFields.push('Téléphone');
      if (!t.bio) missingFields.push('Biographie');
      if (!t.photo_url) missingFields.push('Photo de profil');
      if (!t.city) missingFields.push('Ville');
      if (!t.specialties || (Array.isArray(t.specialties) && t.specialties.length === 0)) missingFields.push('Spécialités');
      if (!t.years_experience) missingFields.push("Années d'expérience");
      if (!t.hourly_rate) missingFields.push('Tarif horaire');

      if (missingFields.length === 0) continue; // Profile is complete

      const totalFields = 9;
      const completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      const userName = [t.first_name, t.last_name].filter(Boolean).join(' ') || 'Formateur';
      const missingList = missingFields.slice(0, 3).join(', ');
      const extra = missingFields.length > 3 ? ` et ${missingFields.length - 3} autre(s)` : '';

      // Send email
      const sent = await sendProfileReminderEmail(t.email, userName, missingFields, completionPercent, 'trainer');

      // Create in-app notification
      try {
        await createNotification(
          t.id,
          'profile_incomplete',
          `⚠️ Profil complété à ${completionPercent}%`,
          `Il vous manque: ${missingList}${extra}. Complétez votre profil pour une meilleure visibilité!`,
          { missingFields, completionPercent }
        );
      } catch (e) { /* notification creation is best-effort */ }

      if (sent) {
        await pool.query(
          'INSERT INTO email_reminders_log (user_id, reminder_type) VALUES ($1, $2)',
          [t.id, 'profile_incomplete']
        );
        sentCount++;
      }
    }

    // --- COMPANIES ---
    const companies = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name,
             c.company_name, c.domain, c.email_1, c.phone_1, c.address_1, c.fiscal_id
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'profile_incomplete'
            AND sent_at > NOW() - INTERVAL '5 days'
        )
    `);

    for (const c of companies.rows) {
      const missingFields = [];
      if (!c.company_name) missingFields.push("Nom de l'entreprise");
      if (!c.domain) missingFields.push('Domaine');
      if (!c.email_1) missingFields.push('Email de contact');
      if (!c.phone_1) missingFields.push('Téléphone');
      if (!c.address_1) missingFields.push('Adresse');
      if (!c.fiscal_id) missingFields.push('Matricule Fiscal');

      if (missingFields.length === 0) continue;

      const totalFields = 6;
      const completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      const userName = c.company_name || [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Entreprise';
      const missingList = missingFields.slice(0, 3).join(', ');
      const extra = missingFields.length > 3 ? ` et ${missingFields.length - 3} autre(s)` : '';

      const sent = await sendProfileReminderEmail(c.email, userName, missingFields, completionPercent, 'company');

      try {
        await createNotification(
          c.id,
          'profile_incomplete',
          `⚠️ Profil complété à ${completionPercent}%`,
          `Il vous manque: ${missingList}${extra}. Complétez votre profil pour une meilleure visibilité!`,
          { missingFields, completionPercent }
        );
      } catch (e) {}

      if (sent) {
        await pool.query(
          'INSERT INTO email_reminders_log (user_id, reminder_type) VALUES ($1, $2)',
          [c.id, 'profile_incomplete']
        );
        sentCount++;
      }
    }

    // --- ORGANISMES ---
    const organismes = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name,
             o.organisme_name, o.domain, o.email AS org_email, o.phone, o.address, o.logo_url
      FROM users u
      JOIN organismes o ON o.user_id = u.id
      WHERE u.role = 'organisme'
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'profile_incomplete'
            AND sent_at > NOW() - INTERVAL '5 days'
        )
    `);

    for (const o of organismes.rows) {
      const missingFields = [];
      if (!o.organisme_name) missingFields.push("Nom de l'organisme");
      if (!o.domain) missingFields.push('Domaine');
      if (!o.org_email) missingFields.push('Email');
      if (!o.phone) missingFields.push('Téléphone');
      if (!o.address) missingFields.push('Adresse');
      if (!o.logo_url) missingFields.push('Logo');

      if (missingFields.length === 0) continue;

      const totalFields = 6;
      const completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      const userName = o.organisme_name || [o.first_name, o.last_name].filter(Boolean).join(' ') || 'Organisme';
      const missingList = missingFields.slice(0, 3).join(', ');
      const extra = missingFields.length > 3 ? ` et ${missingFields.length - 3} autre(s)` : '';

      const sent = await sendProfileReminderEmail(o.email, userName, missingFields, completionPercent, 'organisme');

      try {
        await createNotification(
          o.id,
          'profile_incomplete',
          `⚠️ Profil complété à ${completionPercent}%`,
          `Il vous manque: ${missingList}${extra}. Complétez votre profil pour une meilleure visibilité!`,
          { missingFields, completionPercent }
        );
      } catch (e) {}

      if (sent) {
        await pool.query(
          'INSERT INTO email_reminders_log (user_id, reminder_type) VALUES ($1, $2)',
          [o.id, 'profile_incomplete']
        );
        sentCount++;
      }
    }

    // --- STUDENTS ---
    const students = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.phone
      FROM users u
      WHERE u.role = 'student'
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'profile_incomplete'
            AND sent_at > NOW() - INTERVAL '5 days'
        )
    `);

    for (const s of students.rows) {
      const missingFields = [];
      if (!s.first_name) missingFields.push('Prénom');
      if (!s.last_name) missingFields.push('Nom');
      if (!s.phone) missingFields.push('Téléphone');

      if (missingFields.length === 0) continue;

      const totalFields = 3;
      const completionPercent = Math.round(((totalFields - missingFields.length) / totalFields) * 100);
      const userName = [s.first_name, s.last_name].filter(Boolean).join(' ') || 'Étudiant';
      const missingList = missingFields.join(', ');

      const sent = await sendProfileReminderEmail(s.email, userName, missingFields, completionPercent, 'student');

      try {
        await createNotification(
          s.id,
          'profile_incomplete',
          `⚠️ Profil complété à ${completionPercent}%`,
          `Il vous manque: ${missingList}. Complétez votre profil pour une meilleure visibilité!`,
          { missingFields, completionPercent }
        );
      } catch (e) {}

      if (sent) {
        await pool.query(
          'INSERT INTO email_reminders_log (user_id, reminder_type) VALUES ($1, $2)',
          [s.id, 'profile_incomplete']
        );
        sentCount++;
      }
    }

    console.log(`📧 [Scheduler] Profile reminders complete — ${sentCount} sent (email + notification)`);
  } catch (error) {
    console.error('❌ [Scheduler] Profile reminders error:', error.message);
  }
}

// ============================================================
// Job 2: Mission Alerts for Trainers
// Runs every day at 10:00 AM — sends if last reminder was ≥10 days ago
// ============================================================
async function runMissionAlerts() {
  console.log('📧 [Scheduler] Running mission alerts for trainers...');
  let sentCount = 0;

  try {
    // Get recent active company missions (published in last 15 days)
    const missionsResult = await pool.query(`
      SELECT m.title, m.location, m.is_remote, c.company_name
      FROM missions m
      LEFT JOIN companies c ON m.company_id = c.id
      WHERE m.status = 'active'
        AND (m.source = 'company' OR m.source IS NULL)
        AND m.created_at > NOW() - INTERVAL '15 days'
      ORDER BY m.created_at DESC
      LIMIT 20
    `);

    if (missionsResult.rows.length === 0) {
      console.log('📧 [Scheduler] No recent missions to alert about');
      return;
    }

    const missionCount = missionsResult.rows.length;
    const topMissions = missionsResult.rows.slice(0, 3).map(m => m.title).join(', ');

    // Get trainers who haven't received mission alerts in 10 days
    const trainers = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name
      FROM users u
      JOIN trainers t ON t.user_id = u.id
      WHERE u.role = 'trainer'
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'new_missions'
            AND sent_at > NOW() - INTERVAL '10 days'
        )
    `);

    for (const trainer of trainers.rows) {
      const userName = [trainer.first_name, trainer.last_name].filter(Boolean).join(' ') || 'Formateur';

      // Send email
      const sent = await sendMissionAlertEmail(trainer.email, userName, missionsResult.rows);

      // Create in-app notification
      try {
        await createNotification(
          trainer.id,
          'new_missions',
          `🚀 ${missionCount} nouvelle(s) mission(s) disponible(s)`,
          `Ne manquez pas: ${topMissions}. Consultez les missions pour trouver des opportunités!`,
          { missionCount }
        );
      } catch (e) {}

      if (sent) {
        await pool.query(
          'INSERT INTO email_reminders_log (user_id, reminder_type) VALUES ($1, $2)',
          [trainer.id, 'new_missions']
        );
        sentCount++;
      }
    }

    console.log(`📧 [Scheduler] Mission alerts complete — ${sentCount} sent (email + notification)`);
  } catch (error) {
    console.error('❌ [Scheduler] Mission alerts error:', error.message);
  }
}

// ============================================================
// Job 3: Formation Reminders for Students
// Runs every day at 10:30 AM — sends if last reminder was ≥12 days ago
// ============================================================
async function runFormationReminders() {
  console.log('📧 [Scheduler] Running formation reminders for students...');
  let sentCount = 0;

  try {
    // Count available formations
    const countResult = await pool.query("SELECT COUNT(*) FROM trainings WHERE status != 'archived'");
    const formationCount = parseInt(countResult.rows[0].count) || 0;

    if (formationCount === 0) {
      console.log('📧 [Scheduler] No formations available to remind about');
      return;
    }

    // Get students who haven't received formation reminders in 12 days
    const students = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name
      FROM users u
      WHERE u.role = 'student'
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'new_formations'
            AND sent_at > NOW() - INTERVAL '12 days'
        )
    `);

    for (const student of students.rows) {
      const userName = [student.first_name, student.last_name].filter(Boolean).join(' ') || 'Étudiant';

      // Send email
      const sent = await sendFormationReminderEmail(student.email, userName, formationCount);

      // Create in-app notification
      try {
        await createNotification(
          student.id,
          'new_formations',
          `📚 ${formationCount}+ formations disponibles`,
          `Découvrez les dernières formations professionnelles sur AL-IDHAFA. Investissez dans votre avenir!`,
          { formationCount }
        );
      } catch (e) {}

      if (sent) {
        await pool.query(
          'INSERT INTO email_reminders_log (user_id, reminder_type) VALUES ($1, $2)',
          [student.id, 'new_formations']
        );
        sentCount++;
      }
    }

    console.log(`📧 [Scheduler] Formation reminders complete — ${sentCount} sent (email + notification)`);
  } catch (error) {
    console.error('❌ [Scheduler] Formation reminders error:', error.message);
  }
}

// ============================================================
// Job 4: New Trainers Alerts for Companies
// Runs every day at 11:00 AM — sends if last reminder was ≥10 days ago
// ============================================================
async function runNewTrainersAlerts() {
  console.log('📧 [Scheduler] Running new trainers alerts for companies...');
  let sentCount = 0;

  try {
    // Get trainers registered in the last 15 days
    const newTrainers = await pool.query(`
      SELECT u.first_name, u.last_name, t.domaine, t.specialties
      FROM trainers t
      JOIN users u ON t.user_id = u.id
      WHERE u.role = 'trainer'
        AND t.created_at > NOW() - INTERVAL '15 days'
      ORDER BY t.created_at DESC
      LIMIT 20
    `);

    if (newTrainers.rows.length === 0) {
      console.log('📧 [Scheduler] No new trainers to alert about');
      return;
    }

    const trainerCount = newTrainers.rows.length;
    const topNames = newTrainers.rows.slice(0, 3).map(t =>
      [t.first_name, t.last_name].filter(Boolean).join(' ')
    ).filter(Boolean).join(', ');

    // Get companies who haven't received this alert in 10 days
    const companies = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, c.company_name
      FROM users u
      JOIN companies c ON c.user_id = u.id
      WHERE u.role = 'company'
        AND u.id NOT IN (
          SELECT user_id FROM email_reminders_log
          WHERE reminder_type = 'new_trainers'
            AND sent_at > NOW() - INTERVAL '10 days'
        )
    `);

    for (const company of companies.rows) {
      const userName = company.company_name || [company.first_name, company.last_name].filter(Boolean).join(' ') || 'Entreprise';

      // Send email
      const sent = await sendNewTrainersEmail(company.email, userName, newTrainers.rows);

      // Create in-app notification
      try {
        await createNotification(
          company.id,
          'new_trainers',
          `👥 ${trainerCount} nouveau(x) formateur(s) sur IDHAFA`,
          `Nouveaux formateurs inscrits: ${topNames || 'Consultez la liste'}. Découvrez leurs profils!`,
          { trainerCount }
        );
      } catch (e) {}

      if (sent) {
        await pool.query(
          'INSERT INTO email_reminders_log (user_id, reminder_type) VALUES ($1, $2)',
          [company.id, 'new_trainers']
        );
        sentCount++;
      }
    }

    console.log(`📧 [Scheduler] New trainers alerts complete — ${sentCount} sent (email + notification)`);
  } catch (error) {
    console.error('❌ [Scheduler] New trainers alerts error:', error.message);
  }
}

// ============================================================
// Start the scheduler
// ============================================================
export function startEmailScheduler() {
  console.log('📧 ✅ Email & notification scheduler started');

  // Job 1: Profile reminders — every day at 9:00 AM
  cron.schedule('0 9 * * *', () => {
    runProfileReminders().catch(err => console.error('Scheduler error (profiles):', err));
  }, { timezone: 'Africa/Tunis' });

  // Job 2: Mission alerts for trainers — every day at 10:00 AM (only sends if cooldown passed)
  cron.schedule('0 10 * * *', () => {
    runMissionAlerts().catch(err => console.error('Scheduler error (missions):', err));
  }, { timezone: 'Africa/Tunis' });

  // Job 3: Formation reminders for students — every day at 10:30 AM (only sends if cooldown passed)
  cron.schedule('30 10 * * *', () => {
    runFormationReminders().catch(err => console.error('Scheduler error (formations):', err));
  }, { timezone: 'Africa/Tunis' });

  // Job 4: New trainers alerts for companies — every day at 11:00 AM (only sends if cooldown passed)
  cron.schedule('0 11 * * *', () => {
    runNewTrainersAlerts().catch(err => console.error('Scheduler error (trainers):', err));
  }, { timezone: 'Africa/Tunis' });

  console.log('📧   → Profile reminders: daily at 9:00 AM (cooldown: 5 days) — email + 🔔 notification');
  console.log('📧   → Mission alerts (trainers): daily at 10:00 AM (cooldown: 10 days) — email + 🔔 notification');
  console.log('📧   → Formation reminders (students): daily at 10:30 AM (cooldown: 12 days) — email + 🔔 notification');
  console.log('📧   → New trainers alerts (companies): daily at 11:00 AM (cooldown: 10 days) — email + 🔔 notification');
}

// Export individual jobs for manual testing
export { runProfileReminders, runMissionAlerts, runFormationReminders, runNewTrainersAlerts };
