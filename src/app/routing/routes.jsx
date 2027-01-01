import PanelState from '../../shared/ux/PanelState.jsx';
const MaterialFeed = lazy(() => import('../../features/platform/presentation/MaterialFeed.jsx'));
const Studio = lazy(() => import('../../features/studio/Studio.jsx'));
import { Suspense, lazy } from "react";
import AdminApp from "./LazyAdmin.jsx";
import AppLayout from "../layouts/AppLayout.jsx";
import RequireAccount from "./RequireAccount.jsx";
import RouteErrorPage from "./RouteErrorPage.jsx";
import RouteFeedback from "../../shared/presentation/RouteFeedback.jsx";
const AccessPage = lazy(() => import("../../features/account/presentation/pages/AccessPage.jsx"));
const CompleteProfilePage = lazy(() => import("../../features/account/presentation/pages/CompleteProfilePage.jsx"));
const StudentPage = lazy(() => import("../../features/student/presentation/pages/StudentPage.jsx"));
const ParentLayout = lazy(() => import("../../features/parent/presentation/ParentLayout.jsx"));
const ParentPage = lazy(() => import("../../features/parent/presentation/pages/ParentPage.jsx"));
const TeacherAccessPage = lazy(() => import("../../features/platform/presentation/pages/TeacherAccessPage.jsx"));
const TeacherHomePage = lazy(() => import("../../features/platform/presentation/pages/TeacherHomePage.jsx"));
const TeacherCurriculumPage = lazy(() => import("../../features/platform/presentation/pages/TeacherCurriculumPage.jsx"));
const TeacherDocumentsPage = lazy(() => import("../../features/platform/presentation/pages/TeacherDocumentsPage.jsx"));
const TeacherDocumentPage = lazy(() => import("../../features/platform/presentation/pages/TeacherDocumentPage.jsx"));
const TeacherDocumentEditorPage = lazy(() => import("../../features/platform/presentation/pages/TeacherDocumentEditorPage.jsx"));
const WorkshopsPage = lazy(() => import("../../features/platform/presentation/pages/WorkshopsPage.jsx"));
const ContentPage = lazy(() => import("../../features/platform/presentation/pages/ContentPage.jsx"));
const AssistantPage = lazy(() => import("../../features/platform/presentation/pages/AssistantPage.jsx"));

// Pages come from the URL; forms own transient UI state. The layout stays mounted.
const journeyRoutes = element => [
  { index: true, element },
  ...["books/:bookId", "books/:bookId/units/:unitId", "books/:bookId/units/:unitId/lessons/:lessonId", "books/:bookId/units/:unitId/lessons/:lessonId/activities/:activity"].map(path => ({ path, element })),
];
const contentRoutes = (section, base = `/${section}`, home = "/") => [
  { index: true, element: section === "workshops" ? <WorkshopsPage base={base} home={home} /> : <ContentPage section={section} base={base} home={home} /> },
  ...[":category", ":category/:entryId"].map(path => ({ path, element: section === "workshops" ? <WorkshopsPage base={base} home={home} /> : <ContentPage section={section} base={base} home={home} /> })),
];
const documentRoutes = kind => [
  { index: true, element: <TeacherDocumentsPage kind={kind} /> },
  { path: "new", element: <TeacherDocumentEditorPage kind={kind} /> },
  { path: ":documentId", element: <TeacherDocumentPage kind={kind} /> },
  { path: ":documentId/edit", element: <TeacherDocumentEditorPage kind={kind} /> },
];
export const routes = [
  ...["/privacy","/terms"].map(path => ({path, lazy: async () => ({Component:(await import("../../features/privacy/PrivacyPage.jsx")).default}), errorElement:<RouteErrorPage/>})),
  { path: "/admin/*", element: <Suspense fallback={<PanelState fullscreen title="جاري تحميل لوحة الإدارة…"/>}><AdminApp /></Suspense>, errorElement: <RouteErrorPage /> }, {
  path: "/", element: <AppLayout />, errorElement: <RouteErrorPage />,
  children: [
    { index: true, element: null },
    { path: "student", children: [
      { path: "login", element: <AccessPage role="student" mode="login" /> },
      { path: "register", element: <AccessPage role="student" mode="register" /> },
      { element: <RequireAccount role="student" />, children: [
        { path: "profile", element: <CompleteProfilePage /> },
        { path: "account", element: <StudentPage account /> },
        { path: "dashboard", element: <StudentPage /> },
        { path: "curriculum", element: <StudentPage /> },
        ...journeyRoutes(<StudentPage />),
      ] },
    ] },
    { path: "parent", children: [
      { path: "access", element: <AccessPage role="parent" mode="choice" /> },
      { path: "login", element: <AccessPage role="parent" mode="login" /> },
      { path: "register", element: <AccessPage role="parent" mode="register" /> },
      { element: <RequireAccount role="parent" />, children: [{ element: <ParentLayout />, children: [
        { index: true, element: <ParentPage /> },
        { path: "menu", element: <ParentPage page="menu" /> },
        { path: "children/:childId/menu", element: <ParentPage page="menu" /> },
        { path: "account", element: <ParentPage key="account" page="account" /> },
        ...["add", "create", "link"].map(page => ({ path: `children/${page}`, element: <ParentPage key={page} page={page} /> })),
        { path: "children/:childId", element: <ParentPage /> },
        ...["edit", "progress", "results"].map(page => ({ path: `children/:childId/${page}`, element: <ParentPage key={page} page={page} /> })),
      ] }] },
    ] },
    { path: "teachers", children: [
      { path: "login", element: <TeacherAccessPage key="login" mode="login" /> },
      { path: "register", element: <TeacherAccessPage key="register" mode="register" /> },
      { element: <RequireAccount role="teacher" />, children: [
        { index: true, element: <Studio /> },
        { path: "classes/:roomId", element: <Studio /> },
        { path: "menu", element: <TeacherHomePage /> },
        { path: "account", element: <TeacherHomePage account /> },
        { path: "curriculum", children: [
          { index: true, element: <TeacherCurriculumPage /> },
          ...["grades/:grade", "grades/:grade/books/:bookId", "grades/:grade/books/:bookId/units/:unitId", "grades/:grade/books/:bookId/units/:unitId/lessons/:lessonId"].map(path => ({ path, element: <TeacherCurriculumPage /> })),
        ] },
        { path: "plans", children: documentRoutes("plan") },
        { path: "assessments", children: documentRoutes("assessment") },
      ] },
    ] },
    ...["workshops", "competitions", "initiatives"].map(section => ({ path: section, children: contentRoutes(section) })),
    { path: "assistant", element: <AssistantPage /> },
    { path: "assistant/guide", element: <MaterialFeed/> },
    { path: "*", element: <RouteFeedback /> },
  ],
}];
