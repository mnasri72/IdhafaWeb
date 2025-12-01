export default function defineProfileView(sequelize, DataTypes) {
  const ProfileView = sequelize.define('ProfileView', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    viewer_id: { type: DataTypes.INTEGER },
    viewed_id: { type: DataTypes.INTEGER, allowNull: false },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
  }, {
    tableName: 'profile_views',
    timestamps: false
  });

  return ProfileView;
}
