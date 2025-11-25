export default function defineTrainerVisibility(sequelize, DataTypes) {
  const TrainerVisibility = sequelize.define('TrainerVisibility', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    user_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
    show_email: { type: DataTypes.BOOLEAN, defaultValue: true },
    show_phone: { type: DataTypes.BOOLEAN, defaultValue: true },
    show_photo: { type: DataTypes.BOOLEAN, defaultValue: true },
    show_hourly_rate: { type: DataTypes.BOOLEAN, defaultValue: true },
    show_documents: { type: DataTypes.BOOLEAN, defaultValue: true },
    show_availability: { type: DataTypes.BOOLEAN, defaultValue: true },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
  }, {
    tableName: 'trainer_visibility',
    timestamps: false
  });

  return TrainerVisibility;
}
