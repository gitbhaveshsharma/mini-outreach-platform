import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { User } from "../../models/index.js";
import { AppError } from "../../utils/AppError.js";
import { ERROR_CODE, HTTP } from "../../config/constants.js";
import { env } from "../../config/env.js";
export async function login(
  email: string,
  password: string,
): Promise<{ token: string; user: { id: string; email: string } }> {
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new AppError(
      HTTP.unauthorized,
      ERROR_CODE.unauthorized,
      "Invalid email or password",
    );
  const expiresIn = env.JWT_EXPIRES_IN as SignOptions["expiresIn"];
  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: String(user._id),
    expiresIn,
  });
  return { token, user: { id: String(user._id), email: user.email as string } };
}
