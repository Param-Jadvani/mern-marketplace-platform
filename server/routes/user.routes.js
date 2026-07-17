const express = require('express');
const {
  SignUp,
  Login,
  deleteUser,
  GetUsers,
  VerifyAccount,
  verifyAdminAccount,
  blockAdminAccount,
} = require('../controllers/user.controllers');
const upload = require('../utils/multer');
const { isValidateField } = require('../middlewares/isValidateField');
const { verifyToken } = require('../middlewares/JWT_AUTH');
const { isSuperAdmin } = require('../middlewares/role');
const { verifyRefreshToken } = require('../controllers/refreshtoken.controller');

const UserRouter = express.Router();

UserRouter.get('/', verifyToken, isSuperAdmin, GetUsers);

UserRouter.post('/register', upload.single('profile'), isValidateField, SignUp);

UserRouter.post('/login', isValidateField, Login);

UserRouter.post('/refresh-token', verifyRefreshToken);

UserRouter.get('/verify/:token/:otp', VerifyAccount);

UserRouter.delete('/:id', verifyToken, isSuperAdmin, deleteUser);

UserRouter.patch('/:adminId/verifyadmin', verifyToken, isSuperAdmin, verifyAdminAccount);

UserRouter.patch('/:adminId/blockadmin', verifyToken, isSuperAdmin, blockAdminAccount);
module.exports = UserRouter;
