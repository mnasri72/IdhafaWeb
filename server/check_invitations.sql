-- Quick SQL test to see invitations
SELECT 
  i.id as invitation_id,
  i.status,
  i.message,
  i.created_at,
  sender.email as sender_email,
  sender.role as sender_role,
  receiver.email as receiver_email,
  receiver.role as receiver_role,
  c.company_name
FROM invitations i
JOIN users sender ON i.sender_id = sender.id
JOIN users receiver ON i.receiver_id = receiver.id
LEFT JOIN companies c ON c.user_id = sender.id
ORDER BY i.created_at DESC
LIMIT 10;
