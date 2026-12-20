import User from '../models/User.js';

export const listUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('_id name email role');
    res.json(users);
  } catch (error) {
    next(error);
  }
};
