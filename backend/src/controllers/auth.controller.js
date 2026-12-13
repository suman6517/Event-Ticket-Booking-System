const {
  registerUser,
  loginUser,
  getCurrentUser,
} = require("../services/auth.service");

const toPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  role: user.role,
});

const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await registerUser({ email, password });

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        user: toPublicUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { token, user } = await loginUser({ email, password });

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: toPublicUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const user = await getCurrentUser(req.user.id);

    res.status(200).json({
      success: true,
      message: "Current user retrieved successfully",
      data: {
        user: toPublicUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  me,
};
