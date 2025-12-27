import pool from './src/config/database.js';

// Simulate what the /students/formations endpoint does for user 43
async function testFormationsEndpoint() {
  const userId = 43;

  console.log('=== Testing /students/formations endpoint for user_id:', userId, '===\n');

  let ongoing = [];

  // Test the FIXED formation_orders query (no trainer join)
  try {
    const formationOrdersQuery = `
      SELECT DISTINCT
        t.id,
        t.title,
        t.description,
        t.image_url,
        t.type,
        t.price,
        t.level,
        NULL as instructor,
        fo.created_at as enrolled_date,
        25 as progress,
        'order' as source,
        fo.order_reference,
        fo.status as order_status,
        fo.payment_method
      FROM formation_orders fo
      INNER JOIN trainings t ON t.id = fo.training_id
      LEFT JOIN certificates c ON c.user_id = fo.user_id AND c.training_id = fo.training_id AND c.status = 'approved'
      WHERE fo.user_id = $1 
        AND fo.status = 'paid'
        AND c.id IS NULL
      ORDER BY fo.created_at DESC
    `;
    const formationOrdersRes = await pool.query(formationOrdersQuery, [userId]);
    ongoing = formationOrdersRes.rows || [];
    console.log('Formation orders ongoing count:', ongoing.length);
    console.log('Formation orders data:', JSON.stringify(ongoing, null, 2));
  } catch (err) {
    console.error('Formation orders query error:', err.message);
  }

  console.log('\n=== Result ===');
  console.log('Ongoing formations:', ongoing.length);
  if (ongoing.length > 0) {
    console.log('✅ SUCCESS - formations are being returned');
  } else {
    console.log('❌ FAIL - no formations returned');
  }

  process.exit(0);
}

testFormationsEndpoint();
