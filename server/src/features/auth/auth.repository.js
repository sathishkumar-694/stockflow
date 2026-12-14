import { User } from '../../models/User.model.js'

export async function createUser({ name, email, passwordHash }) {
  const user = await User.create({ name, email, passwordHash })
  return { id: user.id, name: user.name, email: user.email }
}

export function findUserByEmail(email) {
  return User.findOne({ email }).select('+passwordHash').exec()
}

export async function findPublicUserById(id) {
  const user = await User.findById(id).select('_id name email').lean().exec()
  return user ? { id: user._id.toString(), name: user.name, email: user.email } : null
}
