
import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/idhafa_nour'
});

async function test() {
    try {
        const userId = 20;
        console.log('Testing for userId:', userId);

        const trainerRes = await pool.query('SELECT id, referral_code FROM trainers WHERE user_id = $1', [userId]);
        const trainer = trainerRes.rows[0];
        console.log('Trainer found:', trainer);

        const statsRes = await pool.query(
            `SELECT COUNT(*) as referral_count
       FROM trainers
       WHERE referred_by_trainer_id = $1`,
            [trainer.id]
        );
        console.log('Referral count:', statsRes.rows[0]);

        const referredTrainersRes = await pool.query(
            `SELECT t.id, u.first_name, u.last_name, u.email, u.created_at
       FROM trainers t
       JOIN users u ON t.user_id = u.id
       WHERE t.referred_by_trainer_id = $1
       ORDER BY u.created_at DESC`,
            [trainer.id]
        );
        console.log('Referred trainers count:', referredTrainersRes.rows.length);

        const totalReferralsRes = await pool.query(
            `SELECT COUNT(*) as total_count FROM users WHERE referred_by = $1`,
            [userId]
        );
        console.log('Total referrals (users table):', totalReferralsRes.rows[0]);

        const earningsRes = await pool.query(
            `SELECT COALESCE(SUM(amount), 0) as total FROM credit_transactions 
       WHERE trainer_id = $1 AND description LIKE 'Parrainage%'`,
            [trainer.id]
        );
        console.log('Earnings:', earningsRes.rows[0]);

        process.exit(0);
    } catch (err) {
        console.error('Error:', err);
        process.exit(1);
    }
}

test();
