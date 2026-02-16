import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Hospital,
    Eye,
    EyeOff,
    Loader2,
    ArrowRight,
    ShieldCheck,
    HeartPulse,
    Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";

const AuthPage = () => {
    const navigate = useNavigate();
    const { signIn } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isOktaLoading, setIsOktaLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form fields
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (password.length < 6) {
            setError("Password must be at least 6 characters.");
            return;
        }

        setIsSubmitting(true);

        try {
            await signIn(email, password);
            navigate("/", { replace: true });
        } catch (err: any) {
            setError(err?.message || "An unexpected error occurred.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleOktaSignIn = async () => {
        setError(null);
        setIsOktaLoading(true);
        try {
            toast.info("SSO sign-in is being migrated to the new authentication system. Please use email/password login.");
            setError("SSO sign-in is currently unavailable during migration. Please use email/password.");
        } catch (err: any) {
            setError(err?.message || "Okta sign-in failed. Please try again.");
            setIsOktaLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-background" id="auth-page">
            {/* Left Panel — Branding / Illustration */}
            <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden">
                {/* Gradient background */}
                <div className="absolute inset-0 medical-gradient" />

                {/* Subtle pattern overlay */}
                <div
                    className="absolute inset-0 opacity-[0.07]"
                    style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
                        backgroundSize: "32px 32px",
                    }}
                />

                {/* Animated floating elements */}
                <div className="absolute top-20 left-16 h-64 w-64 bg-white/10 rounded-full blur-3xl animate-pulse-soft" />
                <div
                    className="absolute bottom-32 right-20 h-48 w-48 bg-white/10 rounded-full blur-3xl animate-pulse-soft"
                    style={{ animationDelay: "1s" }}
                />
                <div
                    className="absolute top-1/2 left-1/3 h-32 w-32 bg-white/5 rounded-full blur-2xl animate-pulse-soft"
                    style={{ animationDelay: "0.5s" }}
                />

                {/* Content */}
                <div className="relative z-10 flex flex-col justify-between p-12 w-full">
                    {/* Top */}
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                            <Hospital className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <span className="font-bold text-white text-sm tracking-wide">
                                HMS
                            </span>
                            <span className="text-white/70 text-xs block -mt-0.5">
                                Hospital Management
                            </span>
                        </div>
                    </div>

                    {/* Center hero */}
                    <div className="max-w-md">
                        <h1 className="text-4xl font-extrabold text-white leading-tight tracking-tight mb-4">
                            Streamline Your
                            <br />
                            <span className="text-white/90">Clinical Operations</span>
                        </h1>
                        <p className="text-white/70 text-base leading-relaxed mb-10">
                            A unified platform for patient records, diagnostics,
                            billing, queue management, and more — built for modern
                            healthcare workflows.
                        </p>

                        {/* Feature pills */}
                        <div className="flex flex-wrap gap-3">
                            {[
                                { icon: ShieldCheck, label: "RBAC & Audit Trails" },
                                { icon: HeartPulse, label: "Clinical Safety" },
                                { icon: Activity, label: "Real-time Queue" },
                            ].map((feat) => (
                                <div
                                    key={feat.label}
                                    className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2"
                                >
                                    <feat.icon className="h-3.5 w-3.5 text-white/80" />
                                    <span className="text-xs font-medium text-white/90">
                                        {feat.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bottom */}
                    <p className="text-white/40 text-xs">
                        © {new Date().getFullYear()} HMS — Hospital Management System
                    </p>
                </div>
            </div>

            {/* Right Panel — Auth Form */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16">
                <div className="w-full max-w-[420px] animate-fade-in">
                    {/* Mobile brand (shown on small screens only) */}
                    <div className="flex items-center gap-2.5 mb-10 lg:hidden">
                        <div className="h-8 w-8 rounded-lg medical-gradient flex items-center justify-center">
                            <Hospital className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <div>
                            <span className="font-bold text-foreground text-xs tracking-wide">
                                HMS
                            </span>
                            <span className="text-muted-foreground text-[10px] block -mt-0.5">
                                Hospital Management
                            </span>
                        </div>
                    </div>

                    {/* Logo */}
                    <div className="mb-8 flex justify-center">
                        <img
                            src="/hms_logo.png"
                            alt="HMS Logo"
                            className="h-20 w-auto object-contain"
                        />
                    </div>

                    {/* Error / Success */}
                    {error && (
                        <div
                            id="auth-error"
                            className="mb-5 px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-start gap-2"
                        >
                            <span className="mt-0.5 h-2 w-2 rounded-full bg-destructive shrink-0" />
                            {error}
                        </div>
                    )}


                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-5">

                        <div className="space-y-1.5">
                            <Label htmlFor="email" className="text-xs font-medium">
                                Email Address
                            </Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@hospital.org"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="h-10 text-sm px-3"
                                autoComplete="email"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="password" className="text-xs font-medium">
                                Password
                            </Label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    className="h-10 text-sm px-3 pr-10"
                                    autoComplete="current-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                    tabIndex={-1}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>



                        <Button
                            id="auth-submit"
                            type="submit"
                            disabled={isSubmitting}
                            className={cn(
                                "w-full h-10 text-sm font-semibold gap-2 transition-all duration-200",
                                "medical-gradient hover:opacity-90 text-white border-0",
                                "shadow-lg shadow-primary/20"
                            )}
                        >
                            {isSubmitting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <>
                                    Sign In
                                    <ArrowRight className="h-4 w-4" />
                                </>
                            )}
                        </Button>
                    </form>

                    {/* Divider */}
                    <div className="flex items-center gap-3 my-6">
                        <div className="flex-1 h-px bg-border" />
                        <span className="text-[11px] text-muted-foreground uppercase tracking-widest font-medium">
                            OR
                        </span>
                        <div className="flex-1 h-px bg-border" />
                    </div>

                    {/* Okta SSO */}
                    <Button
                        id="auth-okta"
                        type="button"
                        variant="outline"
                        className="w-full h-10 text-sm font-medium gap-2.5 hover:bg-[#00297A]/5 hover:border-[#00297A]/30 transition-all duration-200"
                        onClick={handleOktaSignIn}
                        disabled={isOktaLoading}
                    >
                        {isOktaLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <>
                                {/* Okta logo mark */}
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 100 100"
                                    fill="none"
                                    xmlns="http://www.w3.org/2000/svg"
                                    className="shrink-0"
                                >
                                    <circle cx="50" cy="50" r="50" fill="#00297A" />
                                    <circle cx="50" cy="50" r="25" fill="white" />
                                </svg>
                                Sign in with Okta
                            </>
                        )}
                    </Button>

                    {/* Footer */}
                    <p className="text-center text-[11px] text-muted-foreground mt-8 leading-relaxed">
                        By continuing, you agree to the HMS{" "}
                        <span className="text-primary cursor-pointer hover:underline">
                            Terms of Service
                        </span>{" "}
                        and{" "}
                        <span className="text-primary cursor-pointer hover:underline">
                            Privacy Policy
                        </span>
                        .
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
