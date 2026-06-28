import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/auth/login",
  },
});

export const config = {
  matcher: [
    "/partidas/:path*",
    "/locais/:path*",
    "/times/:path*",
    "/ranking/:path*",
    "/perfil/:path*",
    "/competicoes/:path*",
  ],
};
