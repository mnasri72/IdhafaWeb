import { Sequelize, DataTypes } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'idhafa_nour',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASSWORD || 'postgres',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432,
    dialect: 'postgres',
    logging: false,
    pool: {
      max: 20,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  }
);

// Models will be defined in separate files and imported here
import defineTrainerVisibility from './trainerVisibility.js';
import defineInvitation from './invitation.js';
import defineProfileView from './profileView.js';

const TrainerVisibility = defineTrainerVisibility(sequelize, DataTypes);
const Invitation = defineInvitation(sequelize, DataTypes);
const ProfileView = defineProfileView(sequelize, DataTypes);

// Associations (optional) - keep lightweight: these reference user IDs only

export { sequelize, TrainerVisibility, Invitation, ProfileView, DataTypes };

export default sequelize;
