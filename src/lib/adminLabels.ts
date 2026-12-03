import type { Translations } from "@/contexts/LanguageContext";
import type {
  ContentStatus, EducationalCategory, EducationalContentType, FeedbackCategory, FeedbackStatus,
} from "./adminTypes";

export function feedbackCategoryLabel(t: Translations, category: FeedbackCategory): string {
  switch (category) {
    case "suggestion": return t.adminSuggestion;
    case "bug": return t.adminReportBug;
    case "general": return t.adminGeneralFeedback;
    case "question": return t.adminQuestion;
    case "feature_request": return t.adminFeatureRequest;
    case "content_correction": return t.adminContentCorrection;
  }
}

export function feedbackStatusLabel(t: Translations, status: FeedbackStatus): string {
  switch (status) {
    case "new": return t.adminNew;
    case "reviewing": return t.adminReview;
    case "resolved": return t.adminPublished;
    case "rejected": return t.adminDismiss;
  }
}

export function contentTypeLabel(t: Translations, type: EducationalContentType): string {
  switch (type) {
    case "tip": return t.contentTypeTip;
    case "qa": return t.contentTypeQa;
    case "lesson": return t.contentTypeLesson;
    case "reminder": return t.contentTypeReminder;
    case "announcement": return t.contentTypeAnnouncement;
    case "quran_study": return t.contentTypeQuranStudy;
    case "hadith_study": return t.contentTypeHadithStudy;
    case "article": return t.contentTypeArticle;
  }
}

export function contentCategoryLabel(t: Translations, category: EducationalCategory): string {
  switch (category) {
    case "aqidah": return t.adminCategoryAqidah;
    case "quran": return t.adminCategoryQuran;
    case "hadith": return t.adminCategoryHadith;
    case "worship": return t.adminCategoryWorship;
    case "seerah": return t.adminCategorySeerah;
    case "manners": return t.adminCategoryManners;
    case "general": return t.adminCategoryGeneral;
  }
}

export function contentStatusLabel(t: Translations, status: ContentStatus): string {
  switch (status) {
    case "draft": return t.adminDraft;
    case "published": return t.adminPublished;
    case "archived": return t.adminArchived;
  }
}
