import Joi from "joi";

export const adminLoginSchema = Joi.object({
  email: Joi.string()
    .trim()
    .email({ tlds: { allow: false } })
    .max(254)
    .required(),

  password: Joi.string().min(12).max(1024).required(),
}).required();

export interface AdminLoginBody {
  email: string;
  password: string;
}
