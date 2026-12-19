const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const wrap = require("../utils/wrap");

const SALT_ROUNDS = 12;

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES }
  );
}

function publicUser(user) {
  return { id: user._id, nom: user.nom, email: user.email, role: user.role };
}

const register = wrap(async (req, res) => {
  const nom = String(req.body.nom);
  const email = String(req.body.email);
  const password = String(req.body.password);

  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ message: "Email already used" });
  }

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ nom, email, password: hashed });

  res.status(201).json({ user: publicUser(user) });
});

const login = wrap(async (req, res) => {
  const email = String(req.body.email);
  const password = String(req.body.password);

  const user = await User.findOne({ email }).select("+password");
  const valid = user && (await bcrypt.compare(password, user.password));

  if (!valid) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  res.json({ token: signToken(user), user: publicUser(user) });
});

const me = wrap(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(401).json({ message: "User no longer exists" });
  }
  res.json(user);
});

module.exports = { register, login, me };