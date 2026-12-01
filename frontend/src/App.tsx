import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import * as Sentry from "@sentry/react";
import AppErrorFallback from "@/components/AppErrorFallback";
import { useEffect } from "react";
import Index from "./pages/Index";
import { HOME_LOCALES, localizedPath } from "./pages/landing/locales";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import ConnectAI from "./pages/ConnectAI";
import McpLanding from "./pages/McpLanding";
import AgentPage from "./components/agents/AgentPage";
import { AGENT_LIST } from "./lib/agent-pages";
import ChannelPage from "./pages/channels/ChannelPage";
import ChannelsHub from "./pages/channels/ChannelsHub";
import { CHANNEL_LIST, CHANNELS_PATH } from "./lib/channel-pages";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
// Thumbnails + AI models pages retired from the dashboard (routes commented out below).
// import Thumbnails from "./pages/Thumbnails";
// import ThumbnailReview from "./pages/ThumbnailReview";
// import AIModels from "./pages/AIModels";
import Titles from "./pages/Titles";
import TitlesNew from "./pages/TitlesNew";
import TitlesEdit from "./pages/TitlesEdit";
import Scripts from "./pages/Scripts";
import ScriptsEdit from "./pages/ScriptsEdit";
import ScriptsCreate from "./pages/ScriptsCreate";
import ScriptsLibrary from "./pages/ScriptsLibrary";
import ScriptsLibraryCreate from "./pages/ScriptsLibraryCreate";
import ScriptsLibraryEdit from "./pages/ScriptsLibraryEdit";
import Trending from "./pages/Trending";
import Analytics from "./pages/Analytics";
import AnalyticsOverview from "./pages/analytics/Overview";
import Offers from "./pages/analytics/Offers";
import OfferDetail from "./pages/analytics/OfferDetail";
import AnalyticsLinkDetail from "./pages/analytics/LinkDetail";
import AnalyticsSources from "./pages/analytics/Sources";
import AnalyticsPlatformDetail from "./pages/analytics/PlatformDetail";
import AnalyticsPerformance from "./pages/analytics/Performance";
import Post from "./pages/post/Post";
import PostDrafts from "./pages/post/Drafts";
import PostScheduled from "./pages/post/Scheduled";
import PostApprovals from "./pages/post/Approvals";
import MediaLibrary from "./pages/Media";
import BrandReview from "./pages/public/BrandReview";
import PostHistory from "./pages/post/History";
import ContentCalendarPage from "./pages/CalendarPage";
import Connections from "./pages/Connections";
import Boosts from "./pages/Boosts";
import Review from "./pages/Review";
import ReviewVideo from "./pages/ReviewVideo";
import Settings from "./pages/Settings";
import Stats from "./pages/Stats";
import Monetization from "./pages/Monetization";
import Tracking from "./pages/Tracking";
import TrackingNew from "./pages/TrackingNew";
import TrackingEdit from "./pages/TrackingEdit";
import Summarize from "./pages/Summarize";
import OAuthCallback from "./pages/OAuthCallback";
import VerifyEmail from "./pages/VerifyEmail";
import Onboarding from "./pages/Onboarding";
import FeatureRequests from "./pages/FeatureRequests";
import OnboardingGate from "./components/OnboardingGate";
import Plans from "./pages/Plans";
import Checkout from "./pages/Checkout";
import RevenueCalculator from "./pages/RevenueCalculator";
import ThumbnailPreview from "./pages/ThumbnailPreview";
import FreeToolsHub from "./pages/free-tools/FreeToolsHub";
import YoutubeTranscript from "./pages/free-tools/YoutubeTranscript";
import TiktokTranscript from "./pages/free-tools/TiktokTranscript";
import InstagramTranscript from "./pages/free-tools/InstagramTranscript";
import { AuthProvider } from "./hooks/useAuth";
import { UserRoleProvider } from "./hooks/useUserRole";
import { AIModelProcessingProvider } from "./contexts/AIModelProcessingContext";
import { UserCreditsProvider } from "./contexts/UserCreditsContext";
import ProtectedRoute from "./components/ProtectedRoute";
import ProFeatureRoute from "./components/ProFeatureRoute";
import AnalyticsRoute from "./components/AnalyticsRoute";
import AgencyAdminRoute from "./components/AgencyAdminRoute";
import { BrandScopeProvider } from "./hooks/useBrandScope";
import AgencyUsers from "./pages/agency/Users";
import Outliers from "./pages/Outliers";
import OutliersLibrary from "./pages/OutliersLibrary";
import OutlierBreakdown from "./pages/OutlierBreakdown";

const queryClient = new QueryClient();

// Component to handle external redirects
const ExternalRedirect = ({ to }: { to: string }) => {
  useEffect(() => {
    window.location.href = to;
  }, [to]);
  return null;
};

// Redirect an old `:id` route to the same id under a new base path.
const ParamRedirect = ({ base }: { base: string }) => {
  const { id } = useParams();
  return <Navigate to={id ? `${base}/${id}` : base} replace />;
};

// Names page-load/navigation traces by route pattern (/dashboard/post/:id),
// not by the literal URL. A plain <Routes> when Sentry isn't running.
const SentryRoutes = Sentry.wrapReactRouterRouting(Routes);

const App = () => (
  <Sentry.ErrorBoundary fallback={<AppErrorFallback />}>
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <UserCreditsProvider>
            <UserRoleProvider>
              <BrandScopeProvider>
              <SentryRoutes>
                <Route path="/" element={<Index />} />
                {HOME_LOCALES.filter((l) => l.path !== "/").map((l) => (
                  <Route key={l.code} path={l.path} element={<Index locale={l.code} />} />
                ))}
                <Route path="/auth" element={<Auth />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/ai" element={<ConnectAI />} />
                <Route path="/mcp" element={<McpLanding />} />
                {HOME_LOCALES.filter((l) => l.path !== "/").map((l) => (
                  <Route key={`mcp-${l.code}`} path={localizedPath(l, "/mcp")} element={<McpLanding locale={l.code} />} />
                ))}
                {/* Per-agent setup guides: /claude, /chatgpt, /cursor, ... (src/lib/agent-pages.ts) */}
                {AGENT_LIST.map((a) => (
                  <Route key={a.key} path={a.slug} element={<AgentPage agent={a.key} />} />
                ))}
                {/* Per-channel scheduler guides: /channels and /channels/pinterest, ... (src/lib/channel-pages.ts) */}
                <Route path={CHANNELS_PATH} element={<ChannelsHub />} />
                {CHANNEL_LIST.map((c) => (
                  <Route key={c.key} path={c.slug} element={<ChannelPage channel={c.key} />} />
                ))}
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/youtube-monetization-calculator" element={<RevenueCalculator />} />
                <Route path="/thumbnail-preview" element={<ThumbnailPreview />} />
                <Route path="/free-tools" element={<FreeToolsHub />} />
                <Route path="/free-tools/youtube-transcript" element={<YoutubeTranscript />} />
                <Route path="/free-tools/tiktok-transcript" element={<TiktokTranscript />} />
                <Route path="/free-tools/instagram-transcript" element={<InstagramTranscript />} />
                <Route path="/oauth/callback" element={<OAuthCallback />} />
                <Route path="/verify-email" element={<VerifyEmail />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/review/:token" element={<BrandReview />} />
                <Route path="/onboarding" element={
                  <ProtectedRoute>
                    <Onboarding />
                  </ProtectedRoute>
                } />
                <Route path="/blog" element={<ExternalRedirect to="http://13.41.160.78" />} />
                <Route path="/blog/*" element={<ExternalRedirect to="http://13.41.160.78" />} />
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <OnboardingGate>
                      <AIModelProcessingProvider>
                        <DashboardLayout />
                      </AIModelProcessingProvider>
                    </OnboardingGate>
                  </ProtectedRoute>
                }>
                  <Route index element={<Dashboard />} />
                  <Route path="outliers" element={
                    <ProFeatureRoute>
                      <Outliers />
                    </ProFeatureRoute>
                  } />
                  <Route path="outliers/library" element={
                    <ProFeatureRoute>
                      <OutliersLibrary />
                    </ProFeatureRoute>
                  } />
                  <Route path="outliers/breakdown/:platform/:videoId" element={
                    <ProFeatureRoute>
                      <OutlierBreakdown />
                    </ProFeatureRoute>
                  } />
                  <Route path="titles/new" element={
                    <ProFeatureRoute>
                      <TitlesNew />
                    </ProFeatureRoute>
                  } />
                  {/* Thumbnails + AI models routes retired.
                  <Route path="thumbnails" element={<Navigate to="/dashboard/thumbnails/create" replace />} />
                  <Route path="thumbnails/create" element={
                    <ProFeatureRoute>
                      <Thumbnails />
                    </ProFeatureRoute>
                  } />
                  <Route path="thumbnails/review" element={
                    <ProFeatureRoute>
                      <ThumbnailReview />
                    </ProFeatureRoute>
                  } />
                  <Route path="ai-models" element={<AIModels />} />
                  */}
                  <Route path="scripts" element={
                    <ProFeatureRoute>
                      <Scripts />
                    </ProFeatureRoute>
                  } />
                  <Route path="scripts/edit/:id" element={
                    <ProFeatureRoute>
                      <ScriptsEdit />
                    </ProFeatureRoute>
                  } />
                  <Route path="scripts/create" element={
                    <ProFeatureRoute>
                      <ScriptsCreate />
                    </ProFeatureRoute>
                  } />
                  <Route path="scripts/create/:id" element={
                    <ProFeatureRoute>
                      <ScriptsCreate />
                    </ProFeatureRoute>
                  } />
                  <Route path="scripts/library" element={
                    <ProFeatureRoute>
                      <ScriptsLibrary />
                    </ProFeatureRoute>
                  } />
                  <Route path="scripts/library/new" element={
                    <ProFeatureRoute>
                      <ScriptsLibraryCreate />
                    </ProFeatureRoute>
                  } />
                  <Route path="scripts/library/edit/:id" element={
                    <ProFeatureRoute>
                      <ScriptsLibraryEdit />
                    </ProFeatureRoute>
                  } />
                  <Route path="billing" element={<Plans />} />
                  <Route path="trending" element={<Trending />} />
                  <Route path="summarize/:videoId" element={<Summarize />} />
                  {/* New Analytics (link-attribution / revenue) feature */}
                  <Route path="analytics" element={<Navigate to="/dashboard/analytics/overview" replace />} />
                  <Route path="analytics/overview" element={<AnalyticsOverview />} />
                  <Route path="analytics/sources" element={<AnalyticsSources />} />
                  {/* Channel + post analytics starts at the Creator tier (src/lib/access.ts) */}
                  <Route path="analytics/audience-growth" element={<Navigate to="/dashboard/analytics/profile" replace />} />
                  <Route path="analytics/profile" element={<AnalyticsRoute><AnalyticsPerformance tab="profile" /></AnalyticsRoute>} />
                  <Route path="analytics/posts" element={<AnalyticsRoute><AnalyticsPerformance tab="posts" /></AnalyticsRoute>} />
                  <Route path="analytics/platform/:id" element={<AnalyticsPlatformDetail />} />
                  {/* Offers (formerly Landing Pages) — amalgamated with Links under Monetization */}
                  <Route path="monetization/offers" element={<Offers />} />
                  <Route path="monetization/offers/:id" element={<OfferDetail />} />
                  <Route path="monetization/links/:id" element={<AnalyticsLinkDetail />} />
                  {/* Redirects from the old analytics/landing-pages + analytics/links paths */}
                  <Route path="analytics/landing-pages" element={<Navigate to="/dashboard/monetization/offers" replace />} />
                  <Route path="analytics/landing-pages/:id" element={<ParamRedirect base="/dashboard/monetization/offers" />} />
                  <Route path="analytics/links" element={<Navigate to="/dashboard/monetization/offers" replace />} />
                  <Route path="analytics/links/:id" element={<ParamRedirect base="/dashboard/monetization/links" />} />
                  {/* Legacy YouTube channel analytics — kept, no sidebar item */}
                  <Route path="channel-analytics" element={<AnalyticsRoute><Analytics /></AnalyticsRoute>} />
                  {/* Multi-platform Post composer + calendar */}
                  <Route path="post" element={<Post />} />
                  <Route path="post/:id" element={<Post />} />
                  <Route path="post/drafts" element={<PostDrafts />} />
                  <Route path="post/scheduled" element={<PostScheduled />} />
                  <Route path="post/approvals" element={<PostApprovals />} />
                  <Route path="media" element={<MediaLibrary />} />
                  <Route path="post/history" element={<PostHistory />} />
                  <Route path="calendar" element={<ContentCalendarPage />} />
                  <Route path="post/calendar" element={<Navigate to="/dashboard/calendar" replace />} />
                  {/* Connect social accounts */}
                  <Route path="connections" element={<Connections />} />
                  {/* Boosts — like-threshold automations (auto repost / auto promo) */}
                  <Route path="boosts" element={<Boosts />} />
                  <Route path="review" element={<Review />} />
                  <Route path="review/video/:id" element={<ReviewVideo />} />
                  <Route path="monetization" element={<Monetization />} />
                  <Route path="stats" element={<Stats />} />
                  <Route path="tracking" element={<Tracking />} />
                  <Route path="tracking/new" element={<TrackingNew />} />
                  <Route path="tracking/edit/:id" element={<TrackingEdit />} />
                  <Route path="settings" element={<Settings />} />
                  <Route path="agency/users" element={<AgencyAdminRoute><AgencyUsers /></AgencyAdminRoute>} />
                  <Route path="feature-requests" element={<FeatureRequests />} />
                </Route>
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </SentryRoutes>
              </BrandScopeProvider>
            </UserRoleProvider>
          </UserCreditsProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </Sentry.ErrorBoundary>
);

export default App;
