import React, { useState } from "react";
import { useNavigate } from "react-router-dom"; // Ensure you import from react-router-dom
import { Github, Loader2 } from "lucide-react";
import { Button } from "../components/ui/button";
import {
      Card,
      CardContent,
      CardDescription,
      CardFooter,
      CardHeader,
      CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "@/lib/api/context/auth/AuthContext";
// import { useAuth } from "../lib/api/context/auth/AuthContext"; // Import the auth context

export default function LoginPage() {
      const { login, register, socialAuth } = useAuth();
      const [email, setEmail] = useState("");
      const [password, setPassword] = useState("");
      const [firstName, setFirstName] = useState("");
      const [lastName, setLastName] = useState("");

      // Use the isLoading states from the mutation hooks
      const { isPending: isLoginLoading } = login;
      const { isPending: isRegisterLoading } = register;
      const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            // Call login mutation from the context
            login.mutate({ email, password });
      };

      const handleRegister = (e: React.FormEvent) => {
            e.preventDefault();
            const fullName = `${firstName} ${lastName}`;
            // Pass the gathered data to the register mutation
            register.mutate({
                  name: fullName,
                  email,
                  password,
                  passwordConfirmation: password, // Adjust if you need a different confirmation value
            });
      };

      const handleOAuthLogin = (provider: "Google" | "GitHub") => {
            // Invoke the social authentication handler from the context
            socialAuth.handleSocialAuth(provider.toLowerCase() as "google" | "github");
      };

      return (
            <div className="container relative flex min-h-screen flex-col items-center justify-center md:grid lg:max-w-none lg:grid-cols-2 lg:px-0">
                  <div className="relative hidden h-full flex-col bg-muted p-10 text-white lg:flex dark:border-r">
                        <div className="absolute inset-0 bg-zinc-900" />
                        <div className="relative z-20 flex items-center text-lg font-medium">
                              <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="mr-2 h-6 w-6"
                              >
                                    <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
                              </svg>
                              RepoHealth
                        </div>
                        <div className="relative z-20 mt-auto">
                              <img src="/repohealth.webp" alt="RepoHealth" className="h-[600px] w-full object-none" />
                        </div>
                        <div className="relative z-20 mt-auto">
                              <blockquote className="space-y-2">
                                    <p className="text-lg">
                                          "This platform has transformed how we monitor our repositories."
                                    </p>
                                    <footer className="text-sm">Nirjala Shakya - Creator of RepoHealth</footer>
                              </blockquote>
                        </div>
                  </div>
                  <div className="lg:p-8">
                        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
                              <div className="flex flex-col space-y-2 text-center">
                                    <h1 className="text-2xl font-semibold tracking-tight">
                                          Welcome back
                                    </h1>
                                    <p className="text-sm text-muted-foreground">
                                          Sign in to your account to continue
                                    </p>
                              </div>
                              <Tabs defaultValue="login" className="w-full">
                                    <TabsList className="grid w-full grid-cols-2">
                                          <TabsTrigger value="login">Login</TabsTrigger>
                                          <TabsTrigger value="register">Register</TabsTrigger>
                                    </TabsList>
                                    <TabsContent value="login">
                                          <Card>
                                                <CardHeader>
                                                      <CardTitle>Login</CardTitle>
                                                      {/* <CardDescription>
                                                            Login to your account using email or OAuth providers.
                                                      </CardDescription> */}
                                                </CardHeader>
                                                <CardContent className="space-y-4">
                                                      {/* <div className="space-y-2">
                                                            <Button
                                                                  variant="outline"
                                                                  className="w-full"
                                                                  onClick={() => handleOAuthLogin("GitHub")}
                                                                  disabled={isLoginLoading}
                                                            >
                                                                  {isLoginLoading ? (
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                  ) : (
                                                                        <Github className="mr-2 h-4 w-4" />
                                                                  )}
                                                                  GitHub
                                                            </Button>
                                                            <Button
                                                                  variant="outline"
                                                                  className="w-full"
                                                                  onClick={() => handleOAuthLogin("Google")}
                                                                  disabled={isLoginLoading}
                                                            >
                                                                  {isLoginLoading ? (
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                  ) : (
                                                                        // Replace with your Google icon if available
                                                                        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                                                                              <path
                                                                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26
                              1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                                                                    fill="#4285F4"
                                                                              />
                                                                              <path
                                                                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23
                              1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99
                              20.53 7.7 23 12 23z"
                                                                                    fill="#34A853"
                                                                              />
                                                                              <path
                                                                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43
                              8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                                                                    fill="#FBBC05"
                                                                              />
                                                                              <path
                                                                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45
                              2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6
                              3.3-4.53 6.16-4.53z"
                                                                                    fill="#EA4335"
                                                                              />
                                                                              <path d="M1 1h22v22H1z" fill="none" />
                                                                        </svg>
                                                                  )}
                                                                  Google
                                                            </Button>
                                                      </div> */}
                                                      {/* <div className="relative">
                                                            <div className="absolute inset-0 flex items-center">
                                                                  <span className="w-full border-t" />
                                                            </div>
                                                            <div className="relative flex justify-center text-xs uppercase">
                                                                  <span className="bg-card px-2 text-muted-foreground">
                                                                        Or continue with
                                                                  </span>
                                                            </div>
                                                      </div> */}
                                                      <form onSubmit={handleSubmit}>
                                                            <div className="grid gap-4">
                                                                  <div className="grid gap-2">
                                                                        <Label htmlFor="email">Email</Label>
                                                                        <Input
                                                                              id="email"
                                                                              type="email"
                                                                              placeholder="name@example.com"
                                                                              value={email}
                                                                              onChange={(e) => setEmail(e.target.value)}
                                                                              required
                                                                        />
                                                                  </div>
                                                                  <div className="grid gap-2">
                                                                        <div className="flex items-center justify-between">
                                                                              <Label htmlFor="password">Password</Label>
                                                                              {/* <a
                                                                                    href="#"
                                                                                    className="text-sm text-primary underline-offset-4 hover:underline"
                                                                              >
                                                                                    Forgot password?
                                                                              </a> */}
                                                                        </div>
                                                                        <Input
                                                                              id="password"
                                                                              type="password"
                                                                              value={password}
                                                                              onChange={(e) => setPassword(e.target.value)}
                                                                              required
                                                                        />
                                                                  </div>
                                                                  <Button type="submit" className="w-full" disabled={isLoginLoading}>
                                                                        {isLoginLoading && (
                                                                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        )}
                                                                        Sign In
                                                                  </Button>
                                                            </div>
                                                      </form>
                                                </CardContent>
                                          </Card>
                                    </TabsContent>
                                    <TabsContent value="register">
                                          <Card>
                                                <CardHeader>
                                                      <CardTitle>Create an account</CardTitle>
                                                      <CardDescription>
                                                            Enter your information to create an account
                                                      </CardDescription>
                                                </CardHeader>
                                                <CardContent className="space-y-4">
                                                      {/* <div className="space-y-2">
                                                            <Button
                                                                  variant="outline"
                                                                  className="w-full"
                                                                  onClick={() => handleOAuthLogin("GitHub")}
                                                                  disabled={isRegisterLoading}
                                                            >
                                                                  {isRegisterLoading ? (
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                  ) : (
                                                                        <Github className="mr-2 h-4 w-4" />
                                                                  )}
                                                                  GitHub
                                                            </Button>
                                                            <Button
                                                                  variant="outline"
                                                                  className="w-full"
                                                                  onClick={() => handleOAuthLogin("Google")}
                                                                  disabled={isRegisterLoading}
                                                            >
                                                                  {isRegisterLoading ? (
                                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                  ) : (
                                                                        // Replace with your Google icon if available
                                                                        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                                                                              <path
                                                                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26
                              1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                                                                    fill="#4285F4"
                                                                              />
                                                                              <path
                                                                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23
                              1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99
                              20.53 7.7 23 12 23z"
                                                                                    fill="#34A853"
                                                                              />
                                                                              <path
                                                                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43
                              8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                                                                    fill="#FBBC05"
                                                                              />
                                                                              <path
                                                                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45
                              2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6
                              3.3-4.53 6.16-4.53z"
                                                                                    fill="#EA4335"
                                                                              />
                                                                              <path d="M1 1h22v22H1z" fill="none" />
                                                                        </svg>
                                                                  )}
                                                                  Google
                                                            </Button>
                                                      </div> */}
                                                      {/* <div className="relative">
                                                            <div className="absolute inset-0 flex items-center">
                                                                  <span className="w-full border-t" />
                                                            </div>
                                                            <div className="relative flex justify-center text-xs uppercase">
                                                                  <span className="bg-card px-2 text-muted-foreground">
                                                                        Or continue with
                                                                  </span>
                                                            </div>
                                                      </div> */}
                                                      <form onSubmit={handleRegister}>
                                                            <div className="grid gap-4">
                                                                  <div className="grid grid-cols-2 gap-4">
                                                                        <div className="grid gap-2">
                                                                              <Label htmlFor="first-name">First name</Label>
                                                                              <Input
                                                                                    id="first-name"
                                                                                    type="text"
                                                                                    value={firstName}
                                                                                    onChange={(e) => setFirstName(e.target.value)}
                                                                                    required
                                                                              />
                                                                        </div>
                                                                        <div className="grid gap-2">
                                                                              <Label htmlFor="last-name">Last name</Label>
                                                                              <Input
                                                                                    id="last-name"
                                                                                    type="text"
                                                                                    value={lastName}
                                                                                    onChange={(e) => setLastName(e.target.value)}
                                                                                    required
                                                                              />
                                                                        </div>
                                                                  </div>
                                                                  <div className="grid gap-2">
                                                                        <Label htmlFor="email">Email</Label>
                                                                        <Input
                                                                              id="email"
                                                                              type="email"
                                                                              placeholder="name@example.com"
                                                                              value={email}
                                                                              onChange={(e) => setEmail(e.target.value)}
                                                                              required
                                                                        />
                                                                  </div>
                                                                  <div className="grid gap-2">
                                                                        <Label htmlFor="password">Password</Label>
                                                                        <Input
                                                                              id="password"
                                                                              type="password"
                                                                              value={password}
                                                                              onChange={(e) => setPassword(e.target.value)}
                                                                              required
                                                                        />
                                                                  </div>
                                                                  <Button type="submit" className="w-full" disabled={isRegisterLoading}>
                                                                        {isRegisterLoading && (
                                                                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                                        )}
                                                                        Create Account
                                                                  </Button>
                                                            </div>
                                                      </form>
                                                </CardContent>
                                                <CardFooter className="flex flex-col">
                                                      <p className="mt-2 text-xs text-muted-foreground">
                                                            By clicking create account, you agree to our{" "}
                                                            <a href="#" className="text-primary underline-offset-4 hover:underline">
                                                                  Terms of Service
                                                            </a>{" "}
                                                            and{" "}
                                                            <a href="#" className="text-primary underline-offset-4 hover:underline">
                                                                  Privacy Policy
                                                            </a>
                                                            .
                                                      </p>
                                                </CardFooter>
                                          </Card>
                                    </TabsContent>
                              </Tabs>
                              <p className="px-8 text-center text-sm text-muted-foreground">
                                    By clicking continue, you agree to our{" "}
                                    <a href="#" className="underline underline-offset-4 hover:text-primary">
                                          Terms of Service
                                    </a>{" "}
                                    and{" "}
                                    <a href="#" className="underline underline-offset-4 hover:text-primary">
                                          Privacy Policy
                                    </a>
                                    .
                              </p>
                        </div>
                  </div>
            </div>
      );
}
