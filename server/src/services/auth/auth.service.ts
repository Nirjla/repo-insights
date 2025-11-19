import { authConfig } from "../../config/auth.config";
import { AppDataSource } from "../../db/data-source";
import { User } from "../../db/entities/user.entity";
import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcrypt';
export class AuthService {
      private userRepository = AppDataSource.getRepository(User)
      async getCurrentUser(userId: string) {
            return await this.userRepository.findOne({ where: { id: userId } });
      }
      async findOrCreateGoogleUser(profile: any) {
            const { id, displayName, emails, photos } = profile;
            const email = emails && emails.length > 0 ? emails[0].value : '';
            const avatar = photos && photos.length > 0 ? photos[0].value : '';
            let user = await this.userRepository.findOne({
                  where: {
                        googleId: id
                  }
            })
            if (!user && email) {
                  // Check if user exists with this email
                  user = await this.userRepository.findOne({ where: { email } });
            } if (!user) {
                  // Create new user
                  user = this.userRepository.create({
                        googleId: id,
                        name: displayName,
                        email,
                        avatar
                  });
                  await this.userRepository.save(user);

            } else if (!user.googleId) {
                  // Update existing user with Google ID
                  user.googleId = id;
                  user.avatar = user.avatar || avatar;
                  await this.userRepository.save(user);
            }

            return user;
      }
      async findOrCreateGithubUser(profile: any) {
            const { id, displayName, emails, photos } = profile;
            const email = emails && emails.length > 0 ? emails[0].value : '';
            const avatar = photos && photos.length > 0 ? photos[0].value : '';
            let user = await this.userRepository.findOne({
                  where: {
                        githubId: id
                  }
            })
            if (!user && email) {
                  // Check if user exists with this email
                  user = await this.userRepository.findOne({ where: { email } });
            } if (!user) {
                  // Create new user
                  user = this.userRepository.create({
                        githubId: id,
                        name: displayName,
                        email,
                        avatar
                  });
                  await this.userRepository.save(user);
            } else if (!user.githubId) {
                  // Update existing user with GitHub ID
                  user.githubId = id.toString();
                  user.avatar = user.avatar || avatar;
                  await this.userRepository.save(user);
            }
            return user;
      }

      generateToken(user: User) {
            const payload = {
                  id: user.id,
                  email: user.email,
                  name: user.name
            }

            // Use type assertion to resolve type issue
            return jwt.sign(
                  payload,
                  authConfig.jwt.secret,
                  { expiresIn: authConfig.jwt.expiresIn } as jwt.SignOptions
            );
      }

      async verifyToken(token: string): Promise<User | null> {
            try {
                  console.log('Verifying token:', token);
                  const decoded: any = jwt.verify(token, authConfig.jwt.secret);
                  console.log('decoded', decoded);
                  return await this.userRepository.findOne({ where: { id: decoded.id } });
            } catch (error) {
                  console.error('Token verification error:', error);
                  return null;
            }
      }

      async register(userData: { name: string; email: string; password: string }) {
            const existingUser = await this.userRepository.findOne({
                  where: { email: userData.email }
            });

            if (existingUser) {
                  throw new Error('User with this email already exists');
            }

            // Hash the password
            const hashedPassword = await bcrypt.hash(userData.password, 10);

            // Create new user
            const user = this.userRepository.create({
                  name: userData.name,
                  email: userData.email,
                  password: hashedPassword
            });

            return await this.userRepository.save(user);
      }

      async login(userData: { email: string; password: string }) {
            const user = await this.userRepository.findOne({
                  where: { email: userData.email }
            }); if (!user) {
                  throw new Error('Invalid email or password');
            }

            // Verify password if it exists
            if (!user.password) {
                  throw new Error('This account doesn\'t have a password. Please use social login.');
            }

            const isPasswordValid = await bcrypt.compare(userData.password, user.password);

            if (!isPasswordValid) {
                  throw new Error('Invalid email or password');
            }

            // Generate token
            const token = this.generateToken(user);

            return { user, token };
      }
      async updateSettings(
            userId: string,
            name?: string,
            email?: string,
            githubAccessToken?: string
      ): Promise<User> {
            const user = await this.userRepository.findOne({ where: { id: userId } });

            if (!user) {
                  throw new Error('User not found');
            }

            if (githubAccessToken) {
                  // Validate the token before encoding
                  if (typeof githubAccessToken !== 'string' || githubAccessToken.trim() === '') {
                        throw new Error('Invalid GitHub access token');
                  }
                  user.githubAccessToken = Buffer.from(githubAccessToken.trim()).toString('base64');
                  console.log("user.githubAccessToken", user.githubAccessToken);
            }

            if (name) user.name = name;
            if (email) user.email = email;

            return await this.userRepository.save(user);
      }

      async getGithubAccessToken(userId: string): Promise<string | null> {
            const user = await this.userRepository.findOne({
                  where: { id: userId },
                  select: ['githubAccessToken']
            });

            // Return null if user doesn't exist or has no token
            if (!user || !user.githubAccessToken) {
                  return null;
            }

            try {
                  console.log("user.githubAccessToken", user.githubAccessToken);
                  // Decode the base64 token
                  const decodedToken = Buffer.from(user.githubAccessToken, 'base64').toString('utf-8');

                  // Validate the decoded token
                  if (!decodedToken || decodedToken.trim() === '') {
                        return null;
                  }

                  return decodedToken.trim();
            } catch (error) {
                  console.error('Error decoding GitHub access token:', error);
                  return null;
            }
      }
}
