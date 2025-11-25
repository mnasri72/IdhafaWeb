export default function defineInvitation(sequelize, DataTypes) {
  const Invitation = sequelize.define('Invitation', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    sender_id: { type: DataTypes.INTEGER },
    receiver_id: { type: DataTypes.INTEGER, allowNull: false },
    message: { type: DataTypes.TEXT },
    status: { type: DataTypes.STRING, defaultValue: 'pending' },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    responded_at: { type: DataTypes.DATE }
  }, {
    tableName: 'invitations',
    timestamps: false
  });

  return Invitation;
}
