import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { authConfig } from './auth.config';
import { AuthService } from '../services/auth/auth.service';

const authService = new AuthService();

export const configurePassport = () => {
      // Google Strategy
      passport.use(new GoogleStrategy({
            clientID: authConfig.google.clientID,
            clientSecret: authConfig.google.clientSecret,
            callbackURL: authConfig.google.callbackURL,
            scope: ['profile', 'email']
      }, async (accessToken: any, refreshToken: any, profile: any, done: any) => {
            try {
                  const user = await authService.findOrCreateGoogleUser(profile);
                  return done(null, user);
            } catch (error) {
                  return done(error, false);
            }
      }));

      // GitHub Strategy
      passport.use(new GitHubStrategy({
            clientID: authConfig.github.clientID,
            clientSecret: authConfig.github.clientSecret,
            callbackURL: authConfig.github.callbackURL,
            scope: ['user:email']
      }, async (accessToken: any, refreshToken: any, profile: any, done: any) => {
            try {
                  const user = await authService.findOrCreateGithubUser(profile);
                  return done(null, user);
            } catch (error) {
                  return done(error, false);
            }
      }));

      return passport;
};