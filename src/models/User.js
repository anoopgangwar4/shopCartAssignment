import mongoose from 'mongoose';

/**
 * Lightweight User model.
 * In this service, users are identified via X-User-Id header.
 * This model exists for future extension (auth, profiles, etc.)
 * and is not required for core cart operations.
 */
const UserSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

UserSchema.index({ userId: 1 }, { unique: true });

const User = mongoose.model('User', UserSchema);

export default User;
