// import { useTranslations } from "next-intl";
// import { useAuthContext } from "@/context/auth-context";

// export type Crumb = { label: string; href?: string };

// export const useCrumbs = (): Crumb[] => {
//   const t = useTranslations("shell");
//   const { currentUser } = useAuthContext();
//   const { assessment, leaf } = useShell();
//   const { segments } = useNav();
//   const root: Crumb = {
//     label: currentUser?.user.institution?.name ?? "QEIT",
//     href: "/",
//   };
//   const [first, second, third, fourth] = segments;
//   const admin = { label: t("crumbs.administration") };
//   const page = (key: string) => ({ label: t(`crumbs.${key}`) });
//   let rest: Crumb[];
//   if (!first) rest = [page("overview")];
//   else if (first === "assessments") {
//     if (!second) rest = [page("assessments")];
//     else if (second === "new")
//       rest = [
//         { label: t("crumbs.assessments"), href: "/assessments" },
//         page("newAssessment"),
//       ];
//     else {
//       const id = decodeURIComponent(second);
//       const title =
//         assessment?.id === id
//           ? assessment.title
//           : (currentUser?.memberships.find((m) => m.assessmentId === id)
//               ?.assessmentTitle ?? "…");
//       const head: Crumb = { label: title, href: `/assessments/${second}` };
//       const leafCrumb = !third
//         ? page("overview")
//         : third === "criteria" && fourth
//           ? { label: decodeURIComponent(fourth) }
//           : t.has(`crumbs.${third}`)
//             ? page(third)
//             : { label: third };
//       rest = [head, leafCrumb];
//     }
//   } else if (first === "reports" && second === "country")
//     rest = [page("country")];
//   else if (
//     [
//       "people",
//       "institutions",
//       "library",
//       "api-clients",
//       "settings",
//       "audit",
//       "ai",
//     ].includes(first)
//   )
//     rest = [admin, page(first)];
//   else rest = [t.has(`crumbs.${first}`) ? page(first) : { label: first }];
//   if (leaf) rest = [...rest.slice(0, -1), { label: leaf }];
//   return [root, ...rest];
// }
