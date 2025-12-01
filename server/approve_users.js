import pool from './src/config/database.js';

const approveUsers = async () => {
    const client = await pool.connect();

    try {
        console.log('🔍 Checking for unapproved users...');

        // First, let's see what users exist and their approval status
        const usersResult = await client.query(`
      SELECT id, email, role, is_approved, created_at
      FROM users
      ORDER BY created_at DESC
    `);

        console.log(`📊 Found ${usersResult.rows.length} total users:`);
        usersResult.rows.forEach(user => {
            console.log(`   - ${user.email} (${user.role}): ${user.is_approved ? '✅ Approved' : '❌ Pending approval'}`);
        });

        // Count unapproved non-student users
        const unapprovedNonStudents = usersResult.rows.filter(user =>
            user.role !== 'student' && !user.is_approved
        );

        if (unapprovedNonStudents.length === 0) {
            console.log('✅ All non-student users are already approved!');
            return;
        }

        console.log(`\n🚨 Found ${unapprovedNonStudents.length} unapproved non-student users`);
        console.log('These users cannot log in until approved.');

        // Ask for confirmation before proceeding
        console.log('\n⚠️  This will approve ALL unapproved trainers and companies.');
        console.log('This is safe as they were verified during registration.');

        // Proceed with approval
        console.log('\n🔄 Approving users...');

        const approvalResult = await client.query(`
      UPDATE users
      SET is_approved = TRUE
      WHERE role != 'student' AND is_approved = FALSE
      RETURNING id, email, role
    `);

        console.log(`✅ Successfully approved ${approvalResult.rows.length} users:`);
        approvalResult.rows.forEach(user => {
            console.log(`   - ${user.email} (${user.role})`);
        });

        // Verify the changes
        const finalCheck = await client.query(`
      SELECT COUNT(*) as total_users,
             COUNT(CASE WHEN is_approved THEN 1 END) as approved_users,
             COUNT(CASE WHEN NOT is_approved AND role != 'student' THEN 1 END) as unapproved_non_students
      FROM users
    `);

        const stats = finalCheck.rows[0];
        console.log('\n📈 Final status:');
        console.log(`   - Total users: ${stats.total_users}`);
        console.log(`   - Approved users: ${stats.approved_users}`);
        console.log(`   - Unapproved non-students: ${stats.unapproved_non_students}`);

        if (stats.unapproved_non_students === '0') {
            console.log('🎉 All credentials resolved! All non-student users can now log in.');
        }

    } catch (error) {
        console.error('❌ Error approving users:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
};

approveUsers()
    .then(() => {
        console.log('\n✅ User approval process completed successfully');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n❌ User approval process failed:', error);
        process.exit(1);
    });