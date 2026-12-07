import { useState, type ReactNode } from "react";
import { LanguageContext, type Lang } from "@/contexts/langContext";

export interface Translations {
  // Nav
  home: string;
  quran: string;
  azkar: string;
  leaderboard: string;
  community: string;
  profile: string;
  search: string;
  settings: string;
  cancel: string;
  // Home
  assalamuAlaikum: string;
  dailyStreak: string;
  days: string;
  sasPoints: string;
  totalSAS: string;
  prayerTimes: string;
  nextPrayer: string;
  quickActions: string;
  readQuran: string;
  quranGoal: string;
  dailyDhikr: string;
  rankings: string;
  qibla: string;
  findQibla: string;
  hijriCalendar: string;
  islamicDates: string;
  duaLibrary: string;
  digitalTasbih: string;
  dailyReminder: string;
  keepBuilding: string;
  away: string;
  // Quran
  quranReader: string;
  quranChallenge: string;
  reader: string;
  challenge: string;
  surah: string;
  page: string;
  juz: string;
  verses: string;
  searchSurah: string;
  back: string;
  audioRecitation: string;
  playAudio: string;
  pauseAudio: string;
  nextAyah: string;
  previousAyah: string;
  repeatOff: string;
  repeatAyah: string;
  repeatPage: string;
  audioLoading: string;
  audioError: string;
  audioUnavailable: string;
  nowPlaying: string;
  seekAudio: string;
  reciter: string;
  selectReciter: string;
  // Memorization
  memorization: string;
  memorizationRevision: string;
  addMemorization: string;
  selectSurah: string;
  fromAyah: string;
  toAyah: string;
  ayahRange: string;
  notStarted: string;
  inProgress: string;
  memorized: string;
  markInProgress: string;
  markMemorized: string;
  markNotStarted: string;
  recordMemorization: string;
  recordRevision: string;
  memorizationSessions: string;
  revisionSessions: string;
  lastRevised: string;
  lastMemorized: string;
  openInReader: string;
  noMemorizationRanges: string;
  memorizedRanges: string;
  revisionDue: string;
  revisionCompleted: string;
  memorizationSaved: string;
  memorizationProgress: string;
  memorizedAyahs: string;
  totalRanges: string;
  deleteRange: string;
  allSurahs: string;
  // Bookmarks & Notes
  bookmarks: string;
  notes: string;
  bookmarksAndNotes: string;
  addBookmark: string;
  removeBookmark: string;
  bookmarked: string;
  noBookmarks: string;
  bookmarkSaved: string;
  bookmarkRemoved: string;
  addNote: string;
  editNote: string;
  deleteNote: string;
  saveNote: string;
  notePlaceholder: string;
  noNotes: string;
  noteSaved: string;
  noteDeleted: string;
  ayah: string;
  openAyah: string;
  note: string;
  // Offline
  offline: string;
  online: string;
  offlineReady: string;
  offlineNotReady: string;
  offlineReadyDesc: string;
  offlineNotReadyDesc: string;
  checkingOffline: string;
  downloadForOffline: string;
  removeOfflineAudio: string;
  audioOfflineReady: string;
  audioOfflineNotReady: string;
  downloading: string;
  downloadComplete: string;
  downloadFailed: string;
  downloadCancelled: string;
  storageLow: string;
  cancelDownload: string;
  offlineAudio: string;
  // Islamic Education / Five Pillars
  islamicEducation: string;
  fivePillars: string;
  fivePillarsTitle: string;
  fivePillarsSubtitle: string;
  lesson: string;
  lessons: string;
  learningObjectives: string;
  authenticSources: string;
  keyPoints: string;
  knowledgeCheck: string;
  markLessonComplete: string;
  backToLessons: string;
  previousLesson: string;
  nextLesson: string;
  learningProgress: string;
  progressSaved: string;
  signInToSaveProgress: string;
  submitQuiz: string;
  retryQuiz: string;
  quizScore: string;
  viewSource: string;
  duaLibrarySub: string;
  digitalTasbihSub: string;
  // Structured Islamic Learning (Phase 4.2)
  structuredLearning: string;
  structuredLearningDesc: string;
  fivePillarsIntegratedDesc: string;
  openFivePillars: string;
  continueLearning: string;
  searchLessons: string;
  allLevels: string;
  noLessonsFound: string;
  track: string;
  unit: string;
  backToTracks: string;
  backToTrack: string;
  practicalApplication: string;
  keyTakeaways: string;
  furtherReading: string;
  educationalDisclaimer: string;
  openQuranReader: string;
  // Islamic Quizzes (Phase 4.3)
  islamicQuizzes: string;
  islamicQuizzesDesc: string;
  quizMode: string;
  quickQuiz: string;
  quickQuizDesc: string;
  categoryQuiz: string;
  categoryQuizDesc: string;
  mixedQuiz: string;
  mixedQuizDesc: string;
  difficultyQuiz: string;
  difficultyQuizDesc: string;
  practiceMode: string;
  practiceModeDesc: string;
  assessmentMode: string;
  assessmentModeDesc: string;
  category: string;
  difficulty: string;
  beginner: string;
  intermediate: string;
  advanced: string;
  questionCount: string;
  startQuiz: string;
  quizSetup: string;
  question: string;
  answered: string;
  explanation: string;
  sources: string;
  source: string;
  previous: string;
  next: string;
  correctAnswers: string;
  yourAnswer: string;
  correctAnswer: string;
  notAnswered: string;
  newQuiz: string;
  quizSaveFailed: string;
  saving: string;
  quizDisclaimer: string;
  quizResultDisclaimer: string;
  openIslamicQuizzes: string;
  // Learning progress dashboard (Phase 4.4)
  learningDashboard: string;
  learningDashboardDesc: string;
  openLearningProgress: string;
  quiz: string;
  personalGrowth: string;
  noDataYet: string;
  overview: string;
  totalLessons: string;
  completedLessons: string;
  quizAttempts: string;
  averageQuizScore: string;
  lastActivity: string;
  noActivityRecorded: string;
  lessonCompletionLabel: string;
  quizResultsLabel: string;
  lessonAndQuizSeparate: string;
  subjectProgress: string;
  noSubjectActivity: string;
  reviewCategory: string;
  continueSection: string;
  lastOpened: string;
  suggestedNextLesson: string;
  incompleteLessons: string;
  continueButton: string;
  continueFromLast: string;
  continueNextInSequence: string;
  continueFirstIncomplete: string;
  allLessonsComplete: string;
  quizPerformance: string;
  bestAttempt: string;
  recentAttempts: string;
  byCategory: string;
  byDifficulty: string;
  mixedAttempts: string;
  noQuizAttempts: string;
  learningHistory: string;
  historyResumed: string;
  historyLessonCompleted: string;
  historyFivePillarsCompleted: string;
  historyQuizCompleted: string;
  related: string;
  noHistory: string;
  goalsAchievements: string;
  learningGoals: string;
  goalOff: string;
  goalWeeklyLessons: string;
  goalTotalLessons: string;
  goalWeeklyQuizzes: string;
  saveLearningGoal: string;
  goalProgress: string;
  goalDisabled: string;
  goalNeutralNote: string;
  goalSaveFailed: string;
  achievements: string;
  achievementFirstLesson: string;
  achievementFirstLessonDesc: string;
  achievementFirstQuiz: string;
  achievementFirstQuizDesc: string;
  achievementFiveLessons: string;
  achievementFiveLessonsDesc: string;
  achievementFirstTrack: string;
  achievementFirstTrackDesc: string;
  achievementTenQuizzes: string;
  achievementTenQuizzesDesc: string;
  earned: string;
  notEarned: string;
  achievementNote: string;
  masteryDisclaimer: string;
  signInToViewProgress: string;
  loadFailed: string;
  retry: string;
  availableLessonsNote: string;
  // Daily Challenges (Phase 5.1)
  dailyChallenges: string;
  dailyChallengesDesc: string;
  todaysChallenges: string;
  todaysFocus: string;
  dailyProgress: string;
  challengesCompletedToday: string;
  availableChallenges: string;
  completedToday: string;
  activeChallenge: string;
  challengeDetails: string;
  markChallengeComplete: string;
  challengeCompletedFeedback: string;
  signInToSaveChallenges: string;
  challengeLoadFailed: string;
  challengeHistory: string;
  noChallengeHistory: string;
  allCategories: string;
  categoryQuran: string;
  categorySalah: string;
  categoryDhikr: string;
  categoryDua: string;
  categoryLearning: string;
  categoryCharacter: string;
  evidenceQuran: string;
  evidenceHadith: string;
  evidenceSuggested: string;
  referenceLabel: string;
  referenceOnlyNote: string;
  challengeQuranRead: string;
  challengeQuranReadDesc: string;
  challengeSalahTime: string;
  challengeSalahTimeDesc: string;
  challengeDhikr: string;
  challengeDhikrDesc: string;
  challengeDua: string;
  challengeDuaDesc: string;
  challengeLearning: string;
  challengeLearningDesc: string;
  challengeCharacter: string;
  challengeCharacterDesc: string;
  refQuran7320: string;
  refQuran4103: string;
  refMuslim2694: string;
  refQuran2186: string;
  refBukhari6475: string;
  challengeNeutralNote: string;
  quranReadingGoal: string;
  quranReadingGoalDesc: string;
  // Personal Journal (Phase 5.2)
  personalJournal: string;
  personalJournalDesc: string;
  journalSignInNote: string;
  journalSignIn: string;
  journalPrivateNote: string;
  journalNewEntry: string;
  journalSearchPlaceholder: string;
  journalAllCategories: string;
  journalNoCategory: string;
  journalCategoryDailyReflection: string;
  journalCategoryGratitude: string;
  journalCategoryQuranReflection: string;
  journalCategoryDua: string;
  journalCategoryPersonalGrowth: string;
  journalCategoryGoodDeeds: string;
  journalCategoryOther: string;
  journalAllDates: string;
  journalSortNewest: string;
  journalSortOldest: string;
  journalClearFilters: string;
  journalNoEntries: string;
  journalNoMatches: string;
  journalCreated: string;
  journalLastEdited: string;
  journalEntryDate: string;
  journalEdit: string;
  journalDelete: string;
  journalDeleteConfirmTitle: string;
  journalDeleteConfirmNote: string;
  journalKeepEntry: string;
  journalConfirmDelete: string;
  journalSaving: string;
  journalSaved: string;
  journalDeleted: string;
  journalSaveFailed: string;
  journalDeleteFailed: string;
  journalTitleLabel: string;
  journalTitlePlaceholder: string;
  journalCategoryLabel: string;
  journalDateLabel: string;
  journalContentLabel: string;
  journalContentPlaceholder: string;
  journalSaveEntry: string;
  journalCancel: string;
  journalBackToList: string;
  journalValidationTitle: string;
  journalValidationContent: string;
  journalValidationDate: string;
  journalConflictNote: string;
  journalReloadLatest: string;
  journalLoadFailed: string;
  // Improved SAS (Phase 5.3)
  sasDerivedLabel: string;
  sasStoredLabel: string;
  sasPreliminary: string;
  sasBackendPending: string;
  sasActivitySaved: string;
  sasAwardUnavailable: string;
  sasAwardInvalid: string;
  sasExplanationTitle: string;
  sasExplanation: string;
  sasNotWorth: string;
  sasNoActivities: string;
  sasUnavailable: string;
  sasGuestNote: string;
  sasCurrentStreak: string;
  sasLongestStreak: string;
  sasActiveDays: string;
  sasRecentActivity: string;
  sasLeaderboardNotice: string;
  sasSessionOnly: string;
  sasEligiblePoints: string;
  sasFinishActivity: string;
  sasActivity: string;
  sasQuranGoalDaily: string;
  sasQuranGoalWeekly: string;
  sasQuranGoalMonthly: string;
  sasAzkarMorning: string;
  sasAzkarEvening: string;
  sasAzkarSleep: string;
  sasAzkarSalah: string;
  sasDailyChallenge: string;
  sasInviteFriend: string;
  yourRank: string;
  daily: string;
  weekly: string;
  monthly: string;
  setGoal: string;
  goalSaved: string;
  progress: string;
  remaining: string;
  complete: string;
  target: string;
  readingGoal: string;
  readingUnit: string;
  dailyTarget: string;
  perDay: string;
  pages: string;
  undoLast: string;
  changeTarget: string;
  // Azkar
  morningAzkar: string;
  eveningAzkar: string;
  sleepAzkar: string;
  afterSalah: string;
  generalDua: string;
  tap: string;
  left: string;
  completed: string;
  comeBackTomorrow: string;
  independentCategories: string;
  repeatableDaily: string;
  step: string;
  duas: string;
  markComplete: string;
  // Leaderboard
  rank: string;
  points: string;
  streak: string;
  // Community
  shareWithCommunity: string;
  // Community improvements (Phase 5.4)
  communityRefresh: string;
  communityFeedLimit: string;
  communityEmpty: string;
  communityLoadError: string;
  communityRetry: string;
  communityLoginRequired: string;
  communityProfileLoading: string;
  communityContentRequired: string;
  communityContentTooLong: string;
  communityCreated: string;
  communityUpdated: string;
  communityDeleted: string;
  communityCreateFailed: string;
  communityUpdateFailed: string;
  communityDeleteFailed: string;
  communityEdit: string;
  communityDelete: string;
  communitySave: string;
  communityCancel: string;
  communityDeletePostTitle: string;
  communityDeletePostBody: string;
  communityLike: string;
  communityUnlike: string;
  communityLikes: string;
  communityComments: string;
  communityAddComment: string;
  communityCommentPlaceholder: string;
  communityCommentSubmit: string;
  communityCommentRequired: string;
  communityCommentTooLong: string;
  communityCommentAdded: string;
  communityCommentDeleted: string;
  communityDefaultAuthor: string;
  communityCommentFailed: string;
  communityDeleteCommentTitle: string;
  communityDeleteCommentBody: string;
  communityReport: string;
  communityReportTitle: string;
  communityReportReason: string;
  communityReportDetails: string;
  communityReportReasonSpam: string;
  communityReportReasonAbuse: string;
  communityReportReasonInappropriate: string;
  communityReportReasonOther: string;
  communityReportSubmit: string;
  communityReportConfirmBody: string;
  communityReportSent: string;
  communityReportDuplicate: string;
  communityReportFailed: string;
  communityReportDetailsTooLong: string;
  communityNotOwner: string;
  communityBusy: string;
  communityLikeFailed: string;
  communityUnlikeFailed: string;
  communityTimeNow: string;
  communityTimeMinutes: string;
  communityTimeHours: string;
  communityTimeDays: string;
  // Profile
  signIn: string;
  signOut: string;
  welcomeTo: string;
  signInToTrack: string;
  signInWithGoogle: string;
  referralCode: string;
  inviteFriends: string;
  shareInviteLink: string;
  sasForFriend: string;
  yourInviteLink: string;
  statistics: string;
  weeklyScore: string;
  totalScore: string;
  azkarStreak: string;
  quranStreak: string;
  totalStreakLabel: string;
  salahStreak: string;
  language: string;
  chooseLanguage: string;
  details: string;
  english: string;
  arabic: string;
  pts: string;
  loading: string;
  // Prayer names
  fajr: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  // Notifications
  notifications: string;
  notificationSettings: string;
  notificationSettingsHelp: string;
  permissionGranted: string;
  permissionDefault: string;
  permissionDenied: string;
  permissionUnsupported: string;
  notificationPermissionHelp: string;
  notificationPermissionDenied: string;
  notificationPermissionDeniedHelp: string;
  notificationUnsupportedHelp: string;
  allowReminders: string;
  enableNotifications: string;
  masterSwitch: string;
  enableAllReminders: string;
  remindMe: string;
  minsBefore: string;
  quietHours: string;
  quietHoursHelp: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  azkarReminders: string;
  nightAzkar: string;
  dailyChallengeReminder: string;
  learningGoalReminder: string;
  reminderTime: string;
  prayerReminders: string;
  prayerRemindersHelp: string;
  localNotificationNotice: string;
  remindersEnabled: string;
  remindersDisabled: string;
  // Auth
  loginRequired: string;
  loginToAccess: string;
  addisAbaba: string;
  // Phase 6 admin dashboard
  admin: string;
  adminDashboard: string;
  adminOverview: string;
  adminForbidden: string;
  adminAccessHelp: string;
  adminNavOverview: string;
  adminNavAnalytics: string;
  adminNavUsers: string;
  adminNavFeedback: string;
  adminNavContent: string;
  adminNavModeration: string;
  adminNavAnnouncements: string;
  adminWelcome: string;
  adminTrustedRoleNotice: string;
  adminMetricVisitors: string;
  adminMetricUniqueVisitors: string;
  adminMetricRegisteredUsers: string;
  adminMetricActiveUsers: string;
  adminMetricViewers: string;
  adminMetricPageViews: string;
  adminMetricFeatureViews: string;
  adminMetricEngagement: string;
  adminNewUsers: string;
  adminDefinitions: string;
  adminVisitorDefinition: string;
  adminUniqueDefinition: string;
  adminRegisteredDefinition: string;
  adminActiveDefinition: string;
  adminViewerDefinition: string;
  adminPageViewDefinition: string;
  adminNotMeasurable: string;
  adminLoadError: string;
  adminActionError: string;
  adminUnknown: string;
  adminUnavailable: string;
  adminPermissionDenied: string;
  adminSignInRequired: string;
  adminUnavailableError: string;
  adminIndexError: string;
  adminOverviewPartialError: string;
  adminActivityUnavailable: string;
  adminTrafficNotMeasurable: string;
  adminPrivateDataNotice: string;
  adminTopPages: string;
  adminTopFeatures: string;
  adminDailyViews: string;
  adminNoAnalytics: string;
  adminAnalyticsLimit: string;
  adminUsersTitle: string;
  adminUsersHelp: string;
  adminSearchUsers: string;
  adminNoUsers: string;
  adminJoined: string;
  adminRole: string;
  adminRoleUser: string;
  adminRoleAdmin: string;
  adminLastActivity: string;
  adminFeedbackTitle: string;
  adminFeedbackHelp: string;
  adminMyFeedback: string;
  adminSubmitFeedback: string;
  adminFeedbackSubject: string;
  adminFeedbackMessage: string;
  adminFeedbackCategory: string;
  adminFeedbackSent: string;
  adminNoFeedback: string;
  adminFeedbackStatus: string;
  adminFeedbackResponse: string;
  adminInternalNotes: string;
  adminAddNote: string;
  adminNote: string;
  adminSave: string;
  adminUpdate: string;
  adminChooseStatus: string;
  adminNew: string;
  adminReportBug: string;
  adminSuggestion: string;
  adminGeneralFeedback: string;
  adminQuestion: string;
  adminFeatureRequest: string;
  adminContentCorrection: string;
  educationTitle: string;
  educationHelp: string;
  educationSearch: string;
  educationAllTypes: string;
  educationAllCategories: string;
  educationNoContent: string;
  educationRead: string;
  educationReference: string;
  educationNotice: string;
  educationBack: string;
  educationUnavailable: string;
  adminContentTitle: string;
  adminContentHelp: string;
  adminNewContent: string;
  adminEditContent: string;
  adminContentType: string;
  adminContentCategory: string;
  adminContentTitleField: string;
  adminContentDescription: string;
  adminContentBody: string;
  adminContentReference: string;
  adminCoverUrl: string;
  adminPreview: string;
  adminSaveDraft: string;
  adminPublish: string;
  adminUnpublish: string;
  adminArchive: string;
  adminStatus: string;
  adminPublished: string;
  adminDraft: string;
  adminArchived: string;
  adminModerationTitle: string;
  adminModerationHelp: string;
  adminReports: string;
  adminNoReports: string;
  adminReportReason: string;
  adminReportDetails: string;
  adminReporter: string;
  adminPost: string;
  adminDecision: string;
  adminResolution: string;
  adminReview: string;
  adminDismiss: string;
  adminActioned: string;
  adminDeletePost: string;
  adminConfirmDeletePost: string;
  adminReportUpdated: string;
  adminAnnouncementsTitle: string;
  adminAnnouncementsHelp: string;
  adminNewAnnouncement: string;
  adminAnnouncementTitle: string;
  adminAnnouncementBody: string;
  adminAnnouncementType: string;
  adminAnnouncementReminder: string;
  adminAnnouncement: string;
  adminPublishedAnnouncements: string;
  adminNoAnnouncements: string;
  adminInAppNotice: string;
  adminNotificationLink: string;
  adminLocalOnly: string;
  contentTypeTip: string;
  contentTypeQa: string;
  contentTypeLesson: string;
  contentTypeReminder: string;
  contentTypeAnnouncement: string;
  contentTypeQuranStudy: string;
  contentTypeHadithStudy: string;
  contentTypeArticle: string;
  adminCategoryAqidah: string;
  adminCategoryQuran: string;
  adminCategoryHadith: string;
  adminCategoryWorship: string;
  adminCategorySeerah: string;
  adminCategoryManners: string;
  adminCategoryGeneral: string;
}

const en: Translations = {
  home: "Home", quran: "Quran", azkar: "Azkar", leaderboard: "Leaderboard",
  community: "Community", profile: "Profile",
  search: "Search", settings: "Settings", cancel: "Cancel",
  assalamuAlaikum: "Assalamu Alaikum", dailyStreak: "Day Streak!",
  days: "days", sasPoints: "SAS Points", totalSAS: "Total SAS",
  prayerTimes: "Prayer Times", nextPrayer: "Next Prayer",
  quickActions: "Quick Actions", readQuran: "Read Quran",
  quranGoal: "Quran Goal", dailyDhikr: "Daily Dhikr",
    rankings: "Rankings",
    qibla: "Qibla",
    findQibla: "Find Kaaba Direction",
    hijriCalendar: "Hijri Calendar",
    islamicDates: "Islamic Dates",
    duaLibrary: "Dua Library",
    digitalTasbih: "Digital Tasbih",
    dailyReminder: "Daily Reminder", keepBuilding: "Keep building your Akhirah",
  away: "away",
  quranReader: "Quran Reader", quranChallenge: "Quran Challenge",
  reader: "Reader", challenge: "Challenge",
  surah: "Surah", page: "Page", juz: "Juz", verses: "verses",
  searchSurah: "Search surah...", back: "Back",
  audioRecitation: "Audio Recitation",
  playAudio: "Play",
  pauseAudio: "Pause",
  nextAyah: "Next ayah",
  previousAyah: "Previous ayah",
  repeatOff: "Repeat off",
  repeatAyah: "Repeat ayah",
  repeatPage: "Repeat page",
  audioLoading: "Loading audio...",
  audioError: "Audio could not be played. Check your connection and try again.",
  audioUnavailable: "Audio is unavailable for this ayah.",
  nowPlaying: "Now playing",
  seekAudio: "Seek audio",
  reciter: "Reciter",
  selectReciter: "Select reciter",
  memorization: "Memorization",
  memorizationRevision: "Memorization & Revision",
  addMemorization: "Add Range",
  selectSurah: "Select Surah",
  fromAyah: "From Ayah",
  toAyah: "To Ayah",
  ayahRange: "Ayah Range",
  notStarted: "Not Started",
  inProgress: "In Progress",
  memorized: "Memorized",
  markInProgress: "Mark In Progress",
  markMemorized: "Mark Memorized",
  markNotStarted: "Mark Not Started",
  recordMemorization: "Record Memorization",
  recordRevision: "Complete Revision",
  memorizationSessions: "Memorization sessions",
  revisionSessions: "Revision sessions",
  lastRevised: "Last revised",
  lastMemorized: "Last memorized",
  openInReader: "Open in Reader",
  noMemorizationRanges: "No memorization ranges yet. Add a surah and ayah range to start.",
  memorizedRanges: "Memorized Ranges",
  revisionDue: "Needs Revision",
  revisionCompleted: "Revision recorded",
  memorizationSaved: "Memorization range saved",
  memorizationProgress: "Memorization Progress",
  memorizedAyahs: "Memorized ayahs",
  totalRanges: "Total ranges",
  deleteRange: "Delete",
  allSurahs: "All Surahs",
  bookmarks: "Bookmarks",
  notes: "Notes",
  bookmarksAndNotes: "Bookmarks & Notes",
  addBookmark: "Bookmark",
  removeBookmark: "Remove Bookmark",
  bookmarked: "Bookmarked",
  noBookmarks: "No bookmarks yet. Tap the bookmark icon on an ayah to save it.",
  bookmarkSaved: "Bookmark saved",
  bookmarkRemoved: "Bookmark removed",
  addNote: "Add Note",
  editNote: "Edit Note",
  deleteNote: "Delete Note",
  saveNote: "Save Note",
  notePlaceholder: "Write a personal reflection for this ayah...",
  noNotes: "No notes yet. Add a note to an ayah to keep your reflections.",
  noteSaved: "Note saved",
  noteDeleted: "Note deleted",
  ayah: "Ayah",
  openAyah: "Open Ayah",
  note: "Note",
  offline: "Offline",
  online: "Online",
  offlineReady: "Available offline",
  offlineNotReady: "Not fully offline",
  offlineReadyDesc: "Quran text and essential reader assets are cached on this device.",
  offlineNotReadyDesc: "Connect once to download Quran text for offline reading.",
  checkingOffline: "Checking offline status...",
  downloadForOffline: "Download for offline",
  removeOfflineAudio: "Remove offline audio",
  audioOfflineReady: "Audio available offline",
  audioOfflineNotReady: "Audio not downloaded",
  downloading: "Downloading...",
  downloadComplete: "Download complete",
  downloadFailed: "Download failed",
  downloadCancelled: "Download cancelled",
  storageLow: "Not enough storage available",
  cancelDownload: "Cancel",
  offlineAudio: "Offline audio",
  islamicEducation: "Islamic Education",
  fivePillars: "Five Pillars",
  fivePillarsTitle: "The Five Pillars of Islam",
  fivePillarsSubtitle: "Learn the foundations of Muslim worship through structured, source-based lessons.",
  lesson: "Lesson",
  lessons: "Lessons",
  learningObjectives: "Learning Objectives",
  authenticSources: "Authentic Sources",
  keyPoints: "Key Points to Remember",
  knowledgeCheck: "Knowledge Check",
  markLessonComplete: "Mark Lesson Complete",
  backToLessons: "Back to Lessons",
  previousLesson: "Previous",
  nextLesson: "Next",
  learningProgress: "Learning Progress",
  progressSaved: "Your progress is saved to your account.",
  signInToSaveProgress: "Sign in to save your learning progress across devices.",
  submitQuiz: "Submit Quiz",
  retryQuiz: "Retry Quiz",
  quizScore: "Score",
  viewSource: "View source",
  duaLibrarySub: "Supplications",
  digitalTasbihSub: "Counter",
  structuredLearning: "Structured Learning",
  structuredLearningDesc: "Explore organized tracks, units, and source-referenced lessons at your own pace.",
  fivePillarsIntegratedDesc: "The Five Pillars module is available as a foundational learning path. Your existing progress is preserved.",
  openFivePillars: "Open Five Pillars",
  continueLearning: "Continue learning",
  searchLessons: "Search lessons or topics...",
  allLevels: "All levels",
  noLessonsFound: "No lessons found for this search or filter.",
  track: "Track",
  unit: "Unit",
  backToTracks: "Back to Tracks",
  backToTrack: "Back to Track",
  practicalApplication: "Practical Application",
  keyTakeaways: "Key Takeaways",
  furtherReading: "Further Reading & References",
  educationalDisclaimer: "Educational summary only. Religious explanations should be verified with authentic sources and qualified scholars. This is not a fatwa service.",
  openQuranReader: "Open Quran Reader",
  islamicQuizzes: "Islamic Quizzes",
  islamicQuizzesDesc: "Test your knowledge with source-referenced questions across core Islamic topics.",
  quizMode: "Quiz Mode",
  quickQuiz: "Quick Quiz",
  quickQuizDesc: "5 questions for a fast check.",
  categoryQuiz: "Category Quiz",
  categoryQuizDesc: "Focus on one knowledge domain.",
  mixedQuiz: "Mixed Quiz",
  mixedQuizDesc: "Balanced questions across domains.",
  difficultyQuiz: "Difficulty Quiz",
  difficultyQuizDesc: "Choose beginner, intermediate, or advanced.",
  practiceMode: "Practice Mode",
  practiceModeDesc: "See correct answer and explanation immediately.",
  assessmentMode: "Assessment Mode",
  assessmentModeDesc: "Review answers and explanations after submission.",
  category: "Category",
  difficulty: "Difficulty",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  questionCount: "Number of questions",
  startQuiz: "Start Quiz",
  quizSetup: "Quiz Setup",
  question: "Question",
  answered: "answered",
  explanation: "Explanation",
  sources: "Sources",
  source: "Source",
  previous: "Previous",
  next: "Next",
  correctAnswers: "correct answers",
  yourAnswer: "Your answer",
  correctAnswer: "Correct answer",
  notAnswered: "Not answered",
  newQuiz: "New Quiz",
  quizSaveFailed: "Could not save quiz attempt. Your result is shown above.",
  saving: "Saving...",
  quizDisclaimer: "Educational assessment only. Questions are based on referenced sources and require qualified scholarly review. This is not a fatwa service and a high score does not indicate religious mastery.",
  quizResultDisclaimer: "This result reflects this attempt only. Continue learning from authentic sources and qualified teachers.",
  openIslamicQuizzes: "Open Islamic Quizzes",
  learningDashboard: "Learning Progress",
  learningDashboardDesc: "One place to see your lessons, quiz attempts, and what to study next.",
  openLearningProgress: "View learning progress",
  quiz: "Quiz",
  personalGrowth: "Personal Growth",
  noDataYet: "No data yet",
  overview: "Learning overview",
  totalLessons: "Lessons available",
  completedLessons: "Lessons completed",
  quizAttempts: "Quiz attempts",
  averageQuizScore: "Average quiz score",
  lastActivity: "Last learning activity",
  noActivityRecorded: "No activity recorded yet",
  lessonCompletionLabel: "Lesson completion",
  quizResultsLabel: "Quiz results",
  lessonAndQuizSeparate: "Lesson completion and quiz scores are shown separately.",
  subjectProgress: "Progress by subject",
  noSubjectActivity: "No recorded activity",
  reviewCategory: "Review",
  continueSection: "Continue learning",
  lastOpened: "Last opened lesson",
  suggestedNextLesson: "Suggested next lesson",
  incompleteLessons: "Incomplete lessons",
  continueButton: "Continue",
  continueFromLast: "Continue from last opened lesson",
  continueNextInSequence: "Next in this learning sequence",
  continueFirstIncomplete: "Start the first incomplete lesson",
  allLessonsComplete: "All available lessons are marked complete.",
  quizPerformance: "Quiz performance",
  bestAttempt: "Best attempt",
  recentAttempts: "Recent attempts",
  byCategory: "By category",
  byDifficulty: "By difficulty",
  mixedAttempts: "Mixed attempts are included in the overall total only.",
  noQuizAttempts: "No quiz attempts recorded yet.",
  learningHistory: "Learning history",
  historyResumed: "Learning activity resumed",
  historyLessonCompleted: "Lesson completed",
  historyFivePillarsCompleted: "Five Pillars lesson completed",
  historyQuizCompleted: "Quiz completed",
  related: "Related",
  noHistory: "No learning activity has been recorded yet.",
  goalsAchievements: "Goals and achievements",
  learningGoals: "Learning goals",
  goalOff: "No goal",
  goalWeeklyLessons: "Complete lessons this week",
  goalTotalLessons: "Complete a set number of lessons",
  goalWeeklyQuizzes: "Practice with quizzes this week",
  saveLearningGoal: "Save goal",
  goalProgress: "Progress toward this goal",
  goalDisabled: "Goals are turned off. You can enable them at any time.",
  goalNeutralNote: "Goals are optional and help you organize learning; they do not measure faith.",
  goalSaveFailed: "Could not save your goal. Please try again.",
  achievements: "Achievements",
  achievementFirstLesson: "First lesson completed",
  achievementFirstLessonDesc: "Based on a stored lesson completion.",
  achievementFirstQuiz: "First quiz completed",
  achievementFirstQuizDesc: "Based on a stored quiz attempt.",
  achievementFiveLessons: "Five lessons completed",
  achievementFiveLessonsDesc: "Based on five distinct stored lesson completions.",
  achievementFirstTrack: "First learning track completed",
  achievementFirstTrackDesc: "Based on every lesson in one track being complete.",
  achievementTenQuizzes: "Ten quiz attempts completed",
  achievementTenQuizzesDesc: "Based on ten stored quiz attempts.",
  earned: "Earned",
  notEarned: "Not earned yet",
  achievementNote: "Achievements reflect recorded learning events only; there are no rankings.",
  masteryDisclaimer: "Scores are educational indicators only and do not prove religious mastery.",
  signInToViewProgress: "Sign in to view your personal learning progress.",
  loadFailed: "We could not load your learning progress. Please try again.",
  retry: "Retry",
  availableLessonsNote: "Available lessons are shown even before signing in.",
  dailyChallenges: "Daily Challenges",
  dailyChallengesDesc: "Small, practical habits for consistent Islamic practice.",
  todaysChallenges: "Today's challenges",
  todaysFocus: "Today's focus",
  dailyProgress: "Daily progress",
  challengesCompletedToday: "Challenges completed today",
  availableChallenges: "Available",
  completedToday: "Completed today",
  activeChallenge: "Active",
  challengeDetails: "Challenge details",
  markChallengeComplete: "Mark complete",
  challengeCompletedFeedback: "Challenge completion saved.",
  signInToSaveChallenges: "Sign in to save your challenge completions.",
  challengeLoadFailed: "We could not load your challenges. Please try again.",
  challengeHistory: "Challenge history",
  noChallengeHistory: "No challenge completions recorded yet.",
  allCategories: "All categories",
  categoryQuran: "Qur'an",
  categorySalah: "Salah",
  categoryDhikr: "Dhikr",
  categoryDua: "Dua",
  categoryLearning: "Islamic learning",
  categoryCharacter: "Good character",
  evidenceQuran: "Qur'an reference",
  evidenceHadith: "Hadith reference",
  evidenceSuggested: "Suggested activity",
  referenceLabel: "Reference",
  referenceOnlyNote: "Reference only. Verify wording with authentic sources; no quotation is shown here.",
  challengeQuranRead: "Read a short passage from the Qur'an",
  challengeQuranReadDesc: "Choose an easy recitation today and reflect on its meaning.",
  challengeSalahTime: "Pray the next prayer on time",
  challengeSalahTimeDesc: "Aim to pray the next prayer in its prescribed time and reflect briefly on its meaning.",
  challengeDhikr: "Remember Allah with a short dhikr",
  challengeDhikrDesc: "Take a moment for a short remembrance, such as Subhanallahi wa bihamdihi.",
  challengeDua: "Make a sincere personal dua",
  challengeDuaDesc: "Ask Allah for what you need in simple, sincere words.",
  challengeLearning: "Review one Islamic lesson",
  challengeLearningDesc: "Open a short lesson in Islamic learning or the Five Pillars and review one idea.",
  challengeCharacter: "Speak gently today",
  challengeCharacterDesc: "Avoid a harsh reply and choose gentle words, or remain silent when there is no good to say.",
  refQuran7320: "Qur'an 73:20",
  refQuran4103: "Qur'an 4:103",
  refMuslim2694: "Sahih Muslim 2694",
  refQuran2186: "Qur'an 2:186",
  refBukhari6475: "Sahih al-Bukhari 6475; Sahih Muslim 47",
  challengeNeutralNote: "Challenges are suggested activities, not new religious obligations or rulings. Consult authentic sources and qualified scholars for religious guidance.",
  quranReadingGoal: "Qur'an reading goal",
  quranReadingGoalDesc: "Your existing daily, weekly, or monthly reading goal is preserved here.",
  personalJournal: "Personal Journal",
  personalJournalDesc: "A private space for reflections, gratitude, dua, and personal growth.",
  journalSignInNote: "Journal entries are private to your account. Sign in to write and revisit them.",
  journalSignIn: "Sign in to open your journal",
  journalPrivateNote: "Private to you. Nothing here is shared or analysed.",
  journalNewEntry: "New entry",
  journalSearchPlaceholder: "Search title or reflection...",
  journalAllCategories: "All categories",
  journalNoCategory: "No category",
  journalCategoryDailyReflection: "Daily Reflection",
  journalCategoryGratitude: "Gratitude",
  journalCategoryQuranReflection: "Qur'an Reflection",
  journalCategoryDua: "Dua",
  journalCategoryPersonalGrowth: "Personal Growth",
  journalCategoryGoodDeeds: "Good Deeds",
  journalCategoryOther: "Other",
  journalAllDates: "All dates",
  journalSortNewest: "Newest first",
  journalSortOldest: "Oldest first",
  journalClearFilters: "Clear filters",
  journalNoEntries: "No journal entries yet. Write your first reflection when you are ready.",
  journalNoMatches: "No entries match these filters.",
  journalCreated: "Created",
  journalLastEdited: "Last edited",
  journalEntryDate: "Entry date",
  journalEdit: "Edit",
  journalDelete: "Delete",
  journalDeleteConfirmTitle: "Delete this entry?",
  journalDeleteConfirmNote: "This cannot be undone.",
  journalKeepEntry: "Keep entry",
  journalConfirmDelete: "Delete entry",
  journalSaving: "Saving...",
  journalSaved: "Entry saved.",
  journalDeleted: "Entry deleted.",
  journalSaveFailed: "Your entry was not saved. Your writing is still here; please retry.",
  journalDeleteFailed: "The entry was not deleted. Please retry.",
  journalTitleLabel: "Title",
  journalTitlePlaceholder: "Give this reflection a short title",
  journalCategoryLabel: "Category (optional)",
  journalDateLabel: "Date",
  journalContentLabel: "Reflection",
  journalContentPlaceholder: "Write freely. Arabic text is preserved exactly as entered...",
  journalSaveEntry: "Save entry",
  journalCancel: "Cancel",
  journalBackToList: "Back to entries",
  journalValidationTitle: "Add a short title before saving.",
  journalValidationContent: "Write something before saving.",
  journalValidationDate: "Choose a valid date before saving.",
  journalConflictNote: "This entry changed elsewhere. Your unsaved writing is still shown; reload the latest version before editing again.",
  journalReloadLatest: "Reload latest",
  journalLoadFailed: "We could not load your journal. Please try again.",
  sasDerivedLabel: "Activity-based SAS",
  sasStoredLabel: "Stored SAS",
  sasPreliminary: "Preliminary score from eligible records in your account.",
  sasBackendPending: "Shown for transparency; secure awarding requires a trusted backend.",
  sasActivitySaved: "Activity saved. Points require trusted backend verification.",
  sasAwardUnavailable: "Trusted SAS awarding is not available yet.",
  sasAwardInvalid: "This activity cannot be submitted for points.",
  sasExplanationTitle: "How points are earned",
  sasExplanation: "Qur'an goal completion: 25 daily, 35 weekly, 50 monthly. Azkar: 20 morning, 20 evening, 15 sleep, 15 after salah. Daily challenge: 5 each per day. Opening pages and journal entries earn no points.",
  sasNotWorth: "Points track activity records, not sincerity or spiritual worth.",
  sasNoActivities: "No eligible activity records yet.",
  sasUnavailable: "SAS is temporarily unavailable. Please retry.",
  sasGuestNote: "Sign in to see your activity-based SAS.",
  sasCurrentStreak: "Current streak",
  sasLongestStreak: "Best streak",
  sasActiveDays: "Active days",
  sasRecentActivity: "Recent eligible activity",
  sasLeaderboardNotice: "This ranking uses stored scores. Other users' activity records are private, so it is not a verified SAS ranking.",
  sasSessionOnly: "Session only — no durable SAS record for these steps.",
  sasEligiblePoints: "Eligible points",
  sasFinishActivity: "Finish activity",
  sasActivity: "Eligible activity",
  sasQuranGoalDaily: "Daily Qur'an goal",
  sasQuranGoalWeekly: "Weekly Qur'an goal",
  sasQuranGoalMonthly: "Monthly Qur'an goal",
  sasAzkarMorning: "Morning Azkar",
  sasAzkarEvening: "Evening Azkar",
  sasAzkarSleep: "Sleep Azkar",
  sasAzkarSalah: "After Salah Azkar",
  sasDailyChallenge: "Daily challenge",
  sasInviteFriend: "Friend invites",
  yourRank: "Your Rank",
  daily: "Daily", weekly: "Weekly", monthly: "Monthly",
  setGoal: "Set Goal", goalSaved: "✓ Goal Saved!", progress: "Progress",
  remaining: "remaining", complete: "complete", target: "Target",
  readingGoal: "Reading Goal", readingUnit: "Reading Unit",
  dailyTarget: "Daily target needed", perDay: "per day",
  pages: "pages", undoLast: "Undo last", changeTarget: "Change target",
  morningAzkar: "Morning Azkar", eveningAzkar: "Evening Azkar",
  sleepAzkar: "Sleep Azkar", afterSalah: "After Salah",
  generalDua: "General Dua", tap: "Tap", left: "left",
  completed: "Completed", comeBackTomorrow: "Come back tomorrow to earn more SAS",
  independentCategories: "Each category is independent — complete any for reward",
  repeatableDaily: "Complete steps independently • Repeatable daily",
  step: "Step", duas: "duas", markComplete: "Mark All Complete",
  rank: "Rank", points: "points", streak: "streak",
  shareWithCommunity: "Share something with the community...",
  communityRefresh: "Refresh",
  communityFeedLimit: "Showing the latest {count} posts",
  communityEmpty: "No posts yet. Be the first to share!",
  communityLoadError: "Couldn't load posts.",
  communityRetry: "Try again",
  communityLoginRequired: "Please sign in first",
  communityProfileLoading: "Loading profile...",
  communityContentRequired: "Please write something",
  communityContentTooLong: "Posts are limited to 500 characters",
  communityCreated: "Post shared",
  communityUpdated: "Post updated",
  communityDeleted: "Post deleted",
  communityCreateFailed: "Couldn't share post",
  communityUpdateFailed: "Couldn't update post",
  communityDeleteFailed: "Couldn't delete post",
  communityEdit: "Edit",
  communityDelete: "Delete",
  communitySave: "Save",
  communityCancel: "Cancel",
  communityDeletePostTitle: "Delete this post?",
  communityDeletePostBody: "This cannot be undone.",
  communityLike: "Like",
  communityUnlike: "Unlike",
  communityLikes: "{count} likes",
  communityComments: "{count} comments",
  communityAddComment: "Add comment",
  communityCommentPlaceholder: "Write a comment...",
  communityCommentSubmit: "Post",
  communityCommentRequired: "Please write a comment",
  communityCommentTooLong: "Comments are limited to 300 characters",
  communityCommentAdded: "Comment added",
  communityCommentDeleted: "Comment deleted",
  communityDefaultAuthor: "User",
  communityCommentFailed: "Couldn't save comment",
  communityDeleteCommentTitle: "Delete this comment?",
  communityDeleteCommentBody: "This cannot be undone.",
  communityReport: "Report",
  communityReportTitle: "Report this post",
  communityReportReason: "Reason",
  communityReportDetails: "Details (optional)",
  communityReportReasonSpam: "Spam",
  communityReportReasonAbuse: "Abuse or harassment",
  communityReportReasonInappropriate: "Inappropriate content",
  communityReportReasonOther: "Something else",
  communityReportSubmit: "Send report",
  communityReportConfirmBody: "Send this report to moderators?",
  communityReportSent: "Report submitted",
  communityReportDuplicate: "You already reported this post",
  communityReportFailed: "Couldn't submit report",
  communityReportDetailsTooLong: "Details are limited to 300 characters",
  communityNotOwner: "You can only change your own posts",
  communityBusy: "Please wait...",
  communityLikeFailed: "Couldn't like post",
  communityUnlikeFailed: "Couldn't unlike post",
  communityTimeNow: "now",
  communityTimeMinutes: "{count}m ago",
  communityTimeHours: "{count}h ago",
  communityTimeDays: "{count}d ago",
  signIn: "Sign In", signOut: "Sign Out", welcomeTo: "Welcome to Golden Ahkira",
  signInToTrack: "Sign in to track your progress and compete with others",
  signInWithGoogle: "Sign in with Google",
  referralCode: "Referral Code", inviteFriends: "Invite Friends & Earn!",
  shareInviteLink: "Share Invite Link", sasForFriend: "100 SAS Points for every friend who joins!",
  yourInviteLink: "Your invite link",
  statistics: "Statistics", weeklyScore: "Weekly Score", totalScore: "Total Score",
  azkarStreak: "Azkar Streak", quranStreak: "Quran Streak",
  totalStreakLabel: "Total Streak", salahStreak: "Salah Streak",
  language: "Language", chooseLanguage: "Choose your preferred language",
  details: "Details",
  english: "English", arabic: "Arabic", pts: "pts",
  loading: "Loading...",
  fajr: "Fajr", dhuhr: "Dhuhr", asr: "Asr", maghrib: "Maghrib", isha: "Isha",
  loginRequired: "Login Required", loginToAccess: "Please sign in to access this feature",
  notifications: "Notifications",
  notificationSettings: "Notification settings",
  notificationSettingsHelp: "Choose which local reminders you receive",
  permissionGranted: "Allowed",
  permissionDefault: "Not requested",
  permissionDenied: "Blocked",
  permissionUnsupported: "Not supported",
  notificationPermissionHelp: "Enable browser notifications to receive local reminders.",
  notificationPermissionDenied: "Permission denied",
  notificationPermissionDeniedHelp: "Notifications are blocked in your browser settings. Allow them there to use reminders.",
  notificationUnsupportedHelp: "This browser does not support local notifications.",
  allowReminders: "Allow reminders",
  enableNotifications: "Enable notifications",
  masterSwitch: "Master switch",
  enableAllReminders: "Turn all local reminders on or off",
  remindMe: "Remind me",
  minsBefore: "minutes before",
  quietHours: "Quiet hours",
  quietHoursHelp: "Delay reminders that fall inside this window",
  quietHoursStart: "Start",
  quietHoursEnd: "End",
  azkarReminders: "Azkar reminders",
  nightAzkar: "Night azkar",
  dailyChallengeReminder: "Daily challenge reminder",
  learningGoalReminder: "Learning goal reminder",
  reminderTime: "Reminder time",
  prayerReminders: "Prayer reminders",
  prayerRemindersHelp: "Managed by your existing prayer-times settings",
  localNotificationNotice: "Reminders are scheduled on this device while the app is open. They are not background push notifications and are not guaranteed when the browser or app is closed.",
  remindersEnabled: "Reminders enabled",
  remindersDisabled: "Reminders disabled",
  admin: "Admin",
  adminDashboard: "Admin Dashboard",
  adminOverview: "Overview",
  adminForbidden: "Administrator access only",
  adminAccessHelp: "Your account does not have administrator access. Firestore rules enforce this even if the interface is bypassed.",
  adminNavOverview: "Overview",
  adminNavAnalytics: "Analytics",
  adminNavUsers: "Users",
  adminNavFeedback: "Feedback",
  adminNavContent: "Education",
  adminNavModeration: "Moderation",
  adminNavAnnouncements: "Announcements",
  adminWelcome: "Administration",
  adminTrustedRoleNotice: "Administrative authority comes from the trusted users/{uid}.role field. Roles cannot be changed from the app.",
  adminMetricVisitors: "Visitors",
  adminMetricUniqueVisitors: "Unique visitors",
  adminMetricRegisteredUsers: "Registered users",
  adminMetricActiveUsers: "Active users today",
  adminMetricViewers: "Content viewers",
  adminMetricPageViews: "Page views",
  adminMetricFeatureViews: "Feature views",
  adminMetricEngagement: "Engagement events",
  adminNewUsers: "New users (30 days)",
  adminDefinitions: "Metric definitions",
  adminVisitorDefinition: "Visitors: distinct browser sessions with at least one measured event.",
  adminUniqueDefinition: "Unique visitors: distinct authenticated user IDs, or anonymous sessions when not signed in.",
  adminRegisteredDefinition: "Registered users: documents in the users collection. This is not the same as active users.",
  adminActiveDefinition: "Active users today: distinct signed-in user IDs with a measured event in the last 24 hours.",
  adminViewerDefinition: "Content viewers: distinct sessions that opened an educational article.",
  adminPageViewDefinition: "Page views: measured page events, including repeat views by the same session.",
  adminNotMeasurable: "Not measurable",
  adminLoadError: "We could not load this information. Please try again.",
  adminActionError: "We could not save that change. Please try again.",
  adminUnknown: "Unknown",
  adminUnavailable: "Unavailable",
  adminPermissionDenied: "Access denied by Firestore rules. The project owner must deploy the current rules.",
  adminSignInRequired: "Your session expired. Please sign in again.",
  adminUnavailableError: "Firestore is temporarily unavailable. Please retry.",
  adminIndexError: "A required Firestore index is missing. Ask the project owner to create it.",
  adminOverviewPartialError: "Some dashboard sections could not be loaded. The available counts below are still current.",
  adminActivityUnavailable: "Last activity is unavailable because analytics events could not be read.",
  adminTrafficNotMeasurable: "Traffic source and demographics are not collected; no paid analytics or personal profiles are used.",
  adminPrivateDataNotice: "Private journals, notes, progress details, passwords, and tokens are never read by this dashboard.",
  adminTopPages: "Top pages",
  adminTopFeatures: "Top features",
  adminDailyViews: "Daily page views (UTC, last 14 days)",
  adminNoAnalytics: "No analytics events recorded yet",
  adminAnalyticsLimit: "Events are sampled to the most recent 2,000 stored records. Counts are from Firestore events only.",
  adminUsersTitle: "User management",
  adminUsersHelp: "Read-only directory of basic profile fields. Roles and private user data are not editable here.",
  adminSearchUsers: "Search name or email",
  adminNoUsers: "No users found",
  adminJoined: "Joined",
  adminRole: "Role",
  adminRoleUser: "User",
  adminRoleAdmin: "Administrator",
  adminLastActivity: "Last measured activity",
  adminFeedbackTitle: "Feedback management",
  adminFeedbackHelp: "Review community feedback. Internal notes are visible only to administrators.",
  adminMyFeedback: "My feedback",
  adminSubmitFeedback: "Send feedback",
  adminFeedbackSubject: "Subject",
  adminFeedbackMessage: "Message",
  adminFeedbackCategory: "Category",
  adminFeedbackSent: "Thank you. Your feedback was submitted.",
  adminNoFeedback: "No feedback yet",
  adminFeedbackStatus: "Status",
  adminFeedbackResponse: "Admin response",
  adminInternalNotes: "Internal notes",
  adminAddNote: "Add internal note",
  adminNote: "Note",
  adminSave: "Save",
  adminUpdate: "Update",
  adminChooseStatus: "Choose a status",
  adminNew: "New",
  adminReportBug: "Bug report",
  adminSuggestion: "Suggestion",
  adminGeneralFeedback: "General feedback",
  adminQuestion: "Question",
  adminFeatureRequest: "Feature request",
  adminContentCorrection: "Islamic content correction",
  educationTitle: "Islamic education",
  educationHelp: "Administrator-published articles, tips, lessons, and references.",
  educationSearch: "Search published education",
  educationAllTypes: "All content types",
  educationAllCategories: "All categories",
  educationNoContent: "No published content found",
  educationRead: "Read article",
  educationReference: "Reference",
  educationNotice: "Educational text is written by administrators and is not a fatwa. Quotations and authenticity are not verified by this app.",
  educationBack: "Back to education",
  educationUnavailable: "This article is not available.",
  adminContentTitle: "Educational content",
  adminContentHelp: "Paste content, save a draft, then publish when ready. Drafts and archives are never shown to normal users.",
  adminNewContent: "New content",
  adminEditContent: "Edit content",
  adminContentType: "Content type",
  adminContentCategory: "Category",
  adminContentTitleField: "Title",
  adminContentDescription: "Short description",
  adminContentBody: "Content",
  adminContentReference: "Reference (optional)",
  adminCoverUrl: "HTTPS cover image URL (optional)",
  adminPreview: "Preview",
  adminSaveDraft: "Save draft",
  adminPublish: "Publish",
  adminUnpublish: "Unpublish",
  adminArchive: "Archive",
  adminStatus: "Status",
  adminPublished: "Published",
  adminDraft: "Draft",
  adminArchived: "Archived",
  adminModerationTitle: "Community moderation",
  adminModerationHelp: "Open reports with linked post previews. Destructive actions require confirmation and are recorded on the report where supported by rules.",
  adminReports: "Reports",
  adminNoReports: "No community reports",
  adminReportReason: "Reason",
  adminReportDetails: "Details",
  adminReporter: "Reporter",
  adminPost: "Post",
  adminDecision: "Decision",
  adminResolution: "Resolution note",
  adminReview: "Reviewed",
  adminDismiss: "Dismissed",
  adminActioned: "Action taken",
  adminDeletePost: "Delete reported post",
  adminConfirmDeletePost: "Delete this post? This cannot be undone.",
  adminReportUpdated: "Report decision recorded.",
  adminAnnouncementsTitle: "Announcements",
  adminAnnouncementsHelp: "Publish in-app announcements and reminders. These are not background push notifications.",
  adminNewAnnouncement: "New announcement",
  adminAnnouncementTitle: "Title",
  adminAnnouncementBody: "Message",
  adminAnnouncementType: "Type",
  adminAnnouncementReminder: "Reminder",
  adminAnnouncement: "Announcement",
  adminPublishedAnnouncements: "Announcements",
  adminNoAnnouncements: "No announcements",
  adminInAppNotice: "In-app only — not a device push notification.",
  adminNotificationLink: "Local reminder settings",
  adminLocalOnly: "Prayer and habit reminders still run locally while the app is open.",
  contentTypeTip: "Tip",
  contentTypeQa: "Q&A",
  contentTypeLesson: "Lesson",
  contentTypeReminder: "Reminder",
  contentTypeAnnouncement: "Announcement",
  contentTypeQuranStudy: "Quran study",
  contentTypeHadithStudy: "Hadith study",
  contentTypeArticle: "Article",
  adminCategoryAqidah: "Beliefs",
  adminCategoryQuran: "Quran",
  adminCategoryHadith: "Hadith",
  adminCategoryWorship: "Worship",
  adminCategorySeerah: "Seerah",
  adminCategoryManners: "Manners",
  adminCategoryGeneral: "General",
  addisAbaba: "Addis Ababa",
};

const ar: Translations = {
  home: "الرئيسية", quran: "القرآن", azkar: "الأذكار", leaderboard: "المتصدرين",
  community: "المجتمع", profile: "الملف الشخصي",
  search: "البحث", settings: "الإعدادات", cancel: "إلغاء",
  assalamuAlaikum: "السلام عليكم", dailyStreak: "يوم متواصل!",
  days: "يوم", sasPoints: "نقاط SAS", totalSAS: "إجمالي SAS",
  prayerTimes: "أوقات الصلاة", nextPrayer: "الصلاة القادمة",
  quickActions: "إجراءات سريعة", readQuran: "قراءة القرآن",
  quranGoal: "هدف القرآن", dailyDhikr: "الذكر اليومي", 
  rankings: "الترتيب",
  qibla: "القبلة",
   findQibla: "اتجاه الكعبة",
   hijriCalendar: "التقويم الهجري",
   islamicDates: "المناسبات الإسلامية",
    duaLibrary: "مكتبة الأدعية",
    digitalTasbih: "المسبحة الرقمية",
    dailyReminder: "تذكير يومي", keepBuilding: "واصل بناء آخرتك",
  away: "متبقي",
  quranReader: "القارئ", quranChallenge: "التحديات",
  reader: "القارئ", challenge: "التحديات",
  surah: "سورة", page: "صفحة", juz: "جزء", verses: "آيات",
  searchSurah: "ابحث عن سورة...", back: "رجوع",
  audioRecitation: "التلاوة الصوتية",
  playAudio: "تشغيل",
  pauseAudio: "إيقاف مؤقت",
  nextAyah: "الآية التالية",
  previousAyah: "الآية السابقة",
  repeatOff: "بدون تكرار",
  repeatAyah: "تكرار الآية",
  repeatPage: "تكرار الصفحة",
  audioLoading: "جاري تحميل الصوت...",
  audioError: "تعذر تشغيل الصوت. تحقق من الاتصال وحاول مرة أخرى.",
  audioUnavailable: "الصوت غير متاح لهذه الآية.",
  nowPlaying: "يتم التشغيل الآن",
  seekAudio: "تقديم الصوت",
  reciter: "القارئ",
  selectReciter: "اختر القارئ",
  memorization: "الحفظ",
  memorizationRevision: "الحفظ والمراجعة",
  addMemorization: "إضافة نطاق",
  selectSurah: "اختر السورة",
  fromAyah: "من الآية",
  toAyah: "إلى الآية",
  ayahRange: "نطاق الآيات",
  notStarted: "لم يبدأ",
  inProgress: "قيد الحفظ",
  memorized: "محفوظ",
  markInProgress: "تعيين قيد الحفظ",
  markMemorized: "تعيين كمحفوظ",
  markNotStarted: "تعيين لم يبدأ",
  recordMemorization: "تسجيل جلسة حفظ",
  recordRevision: "إتمام المراجعة",
  memorizationSessions: "جلسات الحفظ",
  revisionSessions: "جلسات المراجعة",
  lastRevised: "آخر مراجعة",
  lastMemorized: "آخر حفظ",
  openInReader: "فتح في القارئ",
  noMemorizationRanges: "لا توجد نطاقات حفظ بعد. أضف سورة ونطاق آيات للبدء.",
  memorizedRanges: "نطاقات محفوظة",
  revisionDue: "يحتاج مراجعة",
  revisionCompleted: "تم تسجيل المراجعة",
  memorizationSaved: "تم حفظ نطاق الحفظ",
  memorizationProgress: "تقدم الحفظ",
  memorizedAyahs: "الآيات المحفوظة",
  totalRanges: "إجمالي النطاقات",
  deleteRange: "حذف",
  allSurahs: "كل السور",
  bookmarks: "العلامات المرجعية",
  notes: "الملاحظات",
  bookmarksAndNotes: "العلامات والملاحظات",
  addBookmark: "حفظ علامة",
  removeBookmark: "إزالة العلامة",
  bookmarked: "محفوظة",
  noBookmarks: "لا توجد علامات مرجعية بعد. اضغط على أيقونة الحفظ بجانب الآية.",
  bookmarkSaved: "تم حفظ العلامة المرجعية",
  bookmarkRemoved: "تمت إزالة العلامة المرجعية",
  addNote: "إضافة ملاحظة",
  editNote: "تعديل الملاحظة",
  deleteNote: "حذف الملاحظة",
  saveNote: "حفظ الملاحظة",
  notePlaceholder: "اكتب تأملًا شخصيًا لهذه الآية...",
  noNotes: "لا توجد ملاحظات بعد. أضف ملاحظة لأي آية للاحتفاظ بتأملاتك.",
  noteSaved: "تم حفظ الملاحظة",
  noteDeleted: "تم حذف الملاحظة",
  ayah: "آية",
  openAyah: "فتح الآية",
  note: "ملاحظة",
  offline: "بدون اتصال",
  online: "متصل",
  offlineReady: "متاح بدون اتصال",
  offlineNotReady: "غير جاهز بالكامل",
  offlineReadyDesc: "تم حفظ نص القرآن وملفات القارئ الأساسية على هذا الجهاز.",
  offlineNotReadyDesc: "اتصل مرة واحدة لتنزيل نص القرآن للقراءة بدون اتصال.",
  checkingOffline: "جارٍ التحقق من حالة الاتصال...",
  downloadForOffline: "تنزيل للاستخدام بدون اتصال",
  removeOfflineAudio: "إزالة الصوت المحفوظ",
  audioOfflineReady: "الصوت متاح بدون اتصال",
  audioOfflineNotReady: "الصوت غير مُنزّل",
  downloading: "جارٍ التنزيل...",
  downloadComplete: "اكتمل التنزيل",
  downloadFailed: "فشل التنزيل",
  downloadCancelled: "تم إلغاء التنزيل",
  storageLow: "مساحة التخزين غير كافية",
  cancelDownload: "إلغاء",
  offlineAudio: "الصوت بدون اتصال",
  islamicEducation: "التعليم الإسلامي",
  fivePillars: "أركان الإسلام",
  fivePillarsTitle: "أركان الإسلام الخمسة",
  fivePillarsSubtitle: "تعلّم أسس عبادة المسلم من خلال دروس منظمة مبنية على المصادر.",
  lesson: "درس",
  lessons: "الدروس",
  learningObjectives: "أهداف التعلم",
  authenticSources: "المصادر الموثوقة",
  keyPoints: "نقاط مهمة للتذكر",
  knowledgeCheck: "اختبار المعرفة",
  markLessonComplete: "تحديد الدرس كمكتمل",
  backToLessons: "العودة إلى الدروس",
  previousLesson: "السابق",
  nextLesson: "التالي",
  learningProgress: "تقدم التعلم",
  progressSaved: "تم حفظ تقدمك في حسابك.",
  signInToSaveProgress: "سجّل الدخول لحفظ تقدمك عبر الأجهزة.",
  submitQuiz: "إرسال الاختبار",
  retryQuiz: "إعادة الاختبار",
  quizScore: "النتيجة",
  viewSource: "عرض المصدر",
  duaLibrarySub: "أدعية",
  digitalTasbihSub: "عداد",
  structuredLearning: "التعلم المنظم",
  structuredLearningDesc: "استكشف مسارات ووحدات ودروسًا منظمة مدعومة بالمصادر بالوتيرة التي تناسبك.",
  fivePillarsIntegratedDesc: "وحدة أركان الإسلام متاحة كمسار تأسيسي. تم الحفاظ على تقدمك الحالي.",
  openFivePillars: "فتح أركان الإسلام",
  continueLearning: "متابعة التعلم",
  searchLessons: "ابحث في الدروس أو المواضيع...",
  allLevels: "كل المستويات",
  noLessonsFound: "لم يتم العثور على دروس لهذا البحث أو الفلتر.",
  track: "مسار",
  unit: "وحدة",
  backToTracks: "العودة للمسارات",
  backToTrack: "العودة للمسار",
  practicalApplication: "التطبيق العملي",
  keyTakeaways: "أهم النقاط",
  furtherReading: "قراءات ومراجع إضافية",
  educationalDisclaimer: "ملخص تعليمي فقط. يجب التحقق من الشروح الدينية من المصادر الموثوقة والعلماء المؤهلين. هذه ليست خدمة فتوى.",
  openQuranReader: "فتح قارئ القرآن",
  islamicQuizzes: "اختبارات إسلامية",
  islamicQuizzesDesc: "اختبر معرفتك بأسئلة مدعومة بالمصادر عبر موضوعات إسلامية أساسية.",
  quizMode: "وضع الاختبار",
  quickQuiz: "اختبار سريع",
  quickQuizDesc: "5 أسئلة لمراجعة سريعة.",
  categoryQuiz: "اختبار حسب الفئة",
  categoryQuizDesc: "التركيز على مجال معرفي واحد.",
  mixedQuiz: "اختبار مختلط",
  mixedQuizDesc: "أسئلة متوازنة عبر المجالات.",
  difficultyQuiz: "اختبار حسب المستوى",
  difficultyQuizDesc: "اختر مبتدئ أو متوسط أو متقدم.",
  practiceMode: "وضع التدريب",
  practiceModeDesc: "شاهد الإجابة الصحيحة والشرح فورًا.",
  assessmentMode: "وضع التقييم",
  assessmentModeDesc: "راجع الإجابات والشروح بعد الإرسال.",
  category: "الفئة",
  difficulty: "المستوى",
  beginner: "مبتدئ",
  intermediate: "متوسط",
  advanced: "متقدم",
  questionCount: "عدد الأسئلة",
  startQuiz: "بدء الاختبار",
  quizSetup: "إعداد الاختبار",
  question: "سؤال",
  answered: "تمت الإجابة",
  explanation: "الشرح",
  sources: "المصادر",
  source: "المصدر",
  previous: "السابق",
  next: "التالي",
  correctAnswers: "إجابات صحيحة",
  yourAnswer: "إجابتك",
  correctAnswer: "الإجابة الصحيحة",
  notAnswered: "لم تتم الإجابة",
  newQuiz: "اختبار جديد",
  quizSaveFailed: "تعذر حفظ محاولة الاختبار. نتيجتك معروضة أعلاه.",
  saving: "جارٍ الحفظ...",
  quizDisclaimer: "تقييم تعليمي فقط. الأسئلة مبنية على مصادر وتتطلب مراجعة علمية مؤهلة. هذه ليست خدمة فتوى والنتيجة العالية لا تعني الإتقان الديني.",
  quizResultDisclaimer: "تعكس هذه النتيجة هذه المحاولة فقط. استمر في التعلم من المصادر الموثوقة والعلماء المؤهلين.",
  openIslamicQuizzes: "فتح الاختبارات الإسلامية",
  learningDashboard: "تقدم التعلم",
  learningDashboardDesc: "مكان واحد لعرض دروسك ومحاولات الاختبارات وما تدرسه بعد.",
  openLearningProgress: "عرض تقدم التعلم",
  quiz: "اختبار",
  personalGrowth: "النمو الشخصي",
  noDataYet: "لا توجد بيانات بعد",
  overview: "نظرة عامة على التعلم",
  totalLessons: "الدروس المتاحة",
  completedLessons: "الدروس المكتملة",
  quizAttempts: "محاولات الاختبار",
  averageQuizScore: "متوسط نتيجة الاختبارات",
  lastActivity: "آخر نشاط تعلمي",
  noActivityRecorded: "لا يوجد نشاط مسجل بعد",
  lessonCompletionLabel: "إكمال الدروس",
  quizResultsLabel: "نتائج الاختبارات",
  lessonAndQuizSeparate: "يُعرض إكمال الدروس ونتيجة الاختبارات بشكل منفصل.",
  subjectProgress: "التقدم حسب الموضوع",
  noSubjectActivity: "لا يوجد نشاط مسجل",
  reviewCategory: "مراجعة",
  continueSection: "متابعة التعلم",
  lastOpened: "آخر درس تم فتحه",
  suggestedNextLesson: "الدرس التالي المقترح",
  incompleteLessons: "دروس غير مكتملة",
  continueButton: "متابعة",
  continueFromLast: "المتابعة من آخر درس تم فتحه",
  continueNextInSequence: "التالي في مسار التعلم هذا",
  continueFirstIncomplete: "البدء بأول درس غير مكتمل",
  allLessonsComplete: "تم تحديد جميع الدروس المتاحة كمكتملة.",
  quizPerformance: "أداء الاختبارات",
  bestAttempt: "أفضل محاولة",
  recentAttempts: "المحاولات الأخيرة",
  byCategory: "حسب الفئة",
  byDifficulty: "حسب المستوى",
  mixedAttempts: "تُدرج المحاولات المختلطة في الإجمالي العام فقط.",
  noQuizAttempts: "لا توجد محاولات اختبار مسجلة بعد.",
  learningHistory: "سجل التعلم",
  historyResumed: "استئناف نشاط التعلم",
  historyLessonCompleted: "اكتمال درس",
  historyFivePillarsCompleted: "اكتمال درس من أركان الإسلام",
  historyQuizCompleted: "اكتمال اختبار",
  related: "ذو الصلة",
  noHistory: "لم يتم تسجيل أي نشاط تعلمي بعد.",
  goalsAchievements: "الأهداف والإنجازات",
  learningGoals: "أهداف التعلم",
  goalOff: "بدون هدف",
  goalWeeklyLessons: "إكمال دروس هذا الأسبوع",
  goalTotalLessons: "إكمال عدد محدد من الدروس",
  goalWeeklyQuizzes: "التدرب بالاختبارات هذا الأسبوع",
  saveLearningGoal: "حفظ الهدف",
  goalProgress: "التقدم نحو هذا الهدف",
  goalDisabled: "الأهداف متوقفة. يمكنك تفعيلها في أي وقت.",
  goalNeutralNote: "الأهداف اختيارية وتساعد على تنظيم التعلم؛ إنها لا تقيس الإيمان.",
  goalSaveFailed: "تعذر حفظ الهدف. يرجى المحاولة مرة أخرى.",
  achievements: "الإنجازات",
  achievementFirstLesson: "إكمال أول درس",
  achievementFirstLessonDesc: "بناءً على إكمال درس مسجل.",
  achievementFirstQuiz: "إكمال أول اختبار",
  achievementFirstQuizDesc: "بناءً على محاولة اختبار مسجلة.",
  achievementFiveLessons: "إكمال خمسة دروس",
  achievementFiveLessonsDesc: "بناءً على خمسة إكمالات درس مختلفة مسجلة.",
  achievementFirstTrack: "إكمال أول مسار تعلمي",
  achievementFirstTrackDesc: "بناءً على إكمال جميع دروس أحد المسارات.",
  achievementTenQuizzes: "إكمال عشر محاولات اختبار",
  achievementTenQuizzesDesc: "بناءً على عشر محاولات اختبار مسجلة.",
  earned: "محقق",
  notEarned: "لم يتحقق بعد",
  achievementNote: "تعكس الإنجازات أحداث التعلم المسجلة فقط؛ لا توجد تصنيفات تنافسية.",
  masteryDisclaimer: "النتائج مؤشرات تعليمية فقط ولا تثبت الإتقان الديني.",
  signInToViewProgress: "سجّل الدخول لعرض تقدمك الشخصي في التعلم.",
  loadFailed: "تعذر تحميل تقدم التعلم. يرجى المحاولة مرة أخرى.",
  retry: "إعادة المحاولة",
  availableLessonsNote: "تظهر الدروس المتاحة حتى قبل تسجيل الدخول.",
  dailyChallenges: "التحديات اليومية",
  dailyChallengesDesc: "عادات قصيرة وعملية لممارسة التعاليم الإسلامية بانتظام.",
  todaysChallenges: "تحديات اليوم",
  todaysFocus: "تركيز اليوم",
  dailyProgress: "تقدم اليوم",
  challengesCompletedToday: "تحديات مكتملة اليوم",
  availableChallenges: "متاح",
  completedToday: "مكتمل اليوم",
  activeChallenge: "نشط",
  challengeDetails: "تفاصيل التحدي",
  markChallengeComplete: "تحديد كمكتمل",
  challengeCompletedFeedback: "تم حفظ إكمال التحدي.",
  signInToSaveChallenges: "سجّل الدخول لحفظ إكمال التحديات.",
  challengeLoadFailed: "تعذر تحميل تحديات اليوم. يرجى المحاولة مرة أخرى.",
  challengeHistory: "سجل التحديات",
  noChallengeHistory: "لا توجد إكمالات تحديات مسجلة بعد.",
  allCategories: "كل الفئات",
  categoryQuran: "القرآن",
  categorySalah: "الصلاة",
  categoryDhikr: "الذكر",
  categoryDua: "الدعاء",
  categoryLearning: "التعلم الإسلامي",
  categoryCharacter: "حسن الخلق",
  evidenceQuran: "مرجع قرآني",
  evidenceHadith: "مرجع حديثي",
  evidenceSuggested: "نشاط مقترح",
  referenceLabel: "المرجع",
  referenceOnlyNote: "المرجع للإحالة فقط؛ تحقق من النص من مصادره الموثوقة. لا يوجد اقتباس هنا.",
  challengeQuranRead: "اقرأ جزءاً يسيراً من القرآن",
  challengeQuranReadDesc: "اختر تلاوة قصيرة سهلة اليوم وتأمل في معناها.",
  challengeSalahTime: "صلِّ الصلاة القادمة في وقتها",
  challengeSalahTimeDesc: "احرص على أداء الصلاة القادمة في وقتها المحدد وتأمل قليلاً في معناها.",
  challengeDhikr: "ردد ذكراً قصيراً",
  challengeDhikrDesc: "خصص لحظة لذكر مأثور قصير، مثل سبحان الله وبحمده.",
  challengeDua: "توجه بدعاء شخصي",
  challengeDuaDesc: "ادعُ الله بما تحتاجه بكلمات بسيطة وصادقة.",
  challengeLearning: "راجع درساً إسلامياً واحداً",
  challengeLearningDesc: "افتح درساً قصيراً في التعلم الإسلامي أو أركان الإسلام وراجع فكرة واحدة.",
  challengeCharacter: "قل كلمة لطيفة اليوم",
  challengeCharacterDesc: "تجنب الرد القاسي، واختر كلاماً لطيفاً أو اصمت عن الكلام الذي لا خير فيه.",
  refQuran7320: "القرآن ٧٣:٢٠",
  refQuran4103: "القرآن ٤:١٠٣",
  refMuslim2694: "صحيح مسلم ٢٦٩٤",
  refQuran2186: "القرآن ٢:١٨٦",
  refBukhari6475: "صحيح البخاري ٦٤٧٥؛ صحيح مسلم ٤٧",
  challengeNeutralNote: "التحديات أنشطة مقترحة، وليست التزامات أو أحكاماً شرعية جديدة. راجع المصادر الموثوقة والعلماء المؤهلين في المسائل الدينية.",
  quranReadingGoal: "هدف قراءة القرآن",
  quranReadingGoalDesc: "هدفك الحالي للقراءة اليومي أو الأسبوعي أو الشهري محفوظ هنا.",
  personalJournal: "المفكرة الشخصية",
  personalJournalDesc: "مساحة خاصة للتأملات والشكر والدعاء والنمو الشخصي.",
  journalSignInNote: "مفكرتك خاصة بحسابك. سجّل الدخول للكتابة والعودة إلى تدويناتك.",
  journalSignIn: "سجّل الدخول لفتح مفكرتك",
  journalPrivateNote: "خاصة بك فقط. لا تتم مشاركة ما هنا أو تحليله.",
  journalNewEntry: "تدوينة جديدة",
  journalSearchPlaceholder: "ابحث في العنوان أو التأمل...",
  journalAllCategories: "كل الفئات",
  journalNoCategory: "بدون فئة",
  journalCategoryDailyReflection: "تأمل يومي",
  journalCategoryGratitude: "شكر",
  journalCategoryQuranReflection: "تأمل قرآني",
  journalCategoryDua: "دعاء",
  journalCategoryPersonalGrowth: "نمو شخصي",
  journalCategoryGoodDeeds: "أعمال صالحة",
  journalCategoryOther: "أخرى",
  journalAllDates: "كل التواريخ",
  journalSortNewest: "الأحدث أولاً",
  journalSortOldest: "الأقدم أولاً",
  journalClearFilters: "مسح المرشحات",
  journalNoEntries: "لا توجد تدوينات بعد. اكتب تأملك الأول متى شئت.",
  journalNoMatches: "لا توجد تدوينات مطابقة لهذه المرشحات.",
  journalCreated: "تاريخ الإنشاء",
  journalLastEdited: "آخر تعديل",
  journalEntryDate: "تاريخ التدوينة",
  journalEdit: "تعديل",
  journalDelete: "حذف",
  journalDeleteConfirmTitle: "حذف هذه التدوينة؟",
  journalDeleteConfirmNote: "لا يمكن التراجع عن هذا الإجراء.",
  journalKeepEntry: "الاحتفاظ بالتدوينة",
  journalConfirmDelete: "حذف التدوينة",
  journalSaving: "جاري الحفظ...",
  journalSaved: "تم حفظ التدوينة.",
  journalDeleted: "تم حذف التدوينة.",
  journalSaveFailed: "لم يتم حفظ التدوينة. ما كتبته ما زال محفوظًا هنا؛ يرجى المحاولة مرة أخرى.",
  journalDeleteFailed: "لم يتم حذف التدوينة. يرجى المحاولة مرة أخرى.",
  journalTitleLabel: "العنوان",
  journalTitlePlaceholder: "اكتب عنوانًا قصيرًا لهذا التأمل",
  journalCategoryLabel: "الفئة (اختياري)",
  journalDateLabel: "التاريخ",
  journalContentLabel: "التأمل",
  journalContentPlaceholder: "اكتب بحرية. يُحفظ النص العربي كما كتبته تمامًا...",
  journalSaveEntry: "حفظ التدوينة",
  journalCancel: "إلغاء",
  journalBackToList: "العودة إلى التدوينات",
  journalValidationTitle: "أضف عنوانًا قصيرًا قبل الحفظ.",
  journalValidationContent: "اكتب شيئًا قبل الحفظ.",
  journalValidationDate: "اختر تاريخًا صحيحًا قبل الحفظ.",
  journalConflictNote: "تم تعديل هذه التدوينة في مكان آخر. ما كتبته لم يُحفظ وما زال ظاهرًا؛ حمّل النسخة الأحدث قبل التعديل مرة أخرى.",
  journalReloadLatest: "تحميل الأحدث",
  journalLoadFailed: "تعذر تحميل مفكرتك. يرجى المحاولة مرة أخرى.",
  sasDerivedLabel: "SAS القائم على النشاط",
  sasStoredLabel: "SAS المخزن",
  sasPreliminary: "نقطة أولية مستمدة من السجلات المؤهلة في حسابك.",
  sasBackendPending: "تُعرض للشفافية؛ الإحصاء الآمن يحتاج إلى خادم موثوق.",
  sasActivitySaved: "تم حفظ النشاط. النقاط تحتاج تحققًا من خادم موثوق.",
  sasAwardUnavailable: "منح نقاط SAS الموثوق غير متاح بعد.",
  sasAwardInvalid: "لا يمكن إرسال هذا النشاط لنقاط.",
  sasExplanationTitle: "كيف تُكتسب النقاط",
  sasExplanation: "إكمال هدف القرآن: ٢٥ يوميًا، ٣٥ أسبوعيًا، ٥٠ شهريًا. الأذكار: ٢٠ للصباح، ٢٠ للمساء، ١٥ للنوم، ١٥ بعد الصلاة. تحدي يومي: ٥ نقاط لكل تحدٍ في اليوم. فتح الصفحات والتدوينات لا يمنح نقاطًا.",
  sasNotWorth: "النقاط تتبع سجلات النشاط، وليست مقياسًا للإخلاص أو القيمة الروحية.",
  sasNoActivities: "لا توجد سجلات نشاط مؤهلة بعد.",
  sasUnavailable: "نقاط SAS غير متاحة مؤقتًا. يرجى المحاولة مرة أخرى.",
  sasGuestNote: "سجّل الدخول لعرض نقاط SAS القائمة على نشاطك.",
  sasCurrentStreak: "التتابع الحالي",
  sasLongestStreak: "أفضل تتابع",
  sasActiveDays: "الأيام النشطة",
  sasRecentActivity: "آخر الأنشطة المؤهلة",
  sasLeaderboardNotice: "يستخدم هذا الترتيب الدرجات المخزنة. سجلات نشاط الآخرين خاصة، لذلك ليس ترتيبًا موثقًا لنقاط SAS.",
  sasSessionOnly: "لهذه الجلسة فقط — لا يوجد سجل SAS دائم لهذه الخطوات.",
  sasEligiblePoints: "نقاط مؤهلة",
  sasFinishActivity: "إنهاء النشاط",
  sasActivity: "نشاط مؤهل",
  sasQuranGoalDaily: "هدف القرآن اليومي",
  sasQuranGoalWeekly: "هدف القرآن الأسبوعي",
  sasQuranGoalMonthly: "هدف القرآن الشهري",
  sasAzkarMorning: "أذكار الصباح",
  sasAzkarEvening: "أذكار المساء",
  sasAzkarSleep: "أذكار النوم",
  sasAzkarSalah: "أذكار بعد الصلاة",
  sasDailyChallenge: "تحدٍ يومي",
  sasInviteFriend: "دعوة الأصدقاء",
  yourRank: "ترتيبك",
  daily: "يومي", weekly: "أسبوعي", monthly: "شهري",
  setGoal: "تعيين الهدف", goalSaved: "✓ تم حفظ الهدف!", progress: "التقدم",
  remaining: "متبقي", complete: "مكتمل", target: "الهدف",
  readingGoal: "هدف القراءة", readingUnit: "وحدة القراءة",
  dailyTarget: "الهدف اليومي المطلوب", perDay: "يومياً",
  pages: "صفحات", undoLast: "تراجع", changeTarget: "تغيير الهدف",
  morningAzkar: "أذكار الصباح", eveningAzkar: "أذكار المساء",
  sleepAzkar: "أذكار النوم", afterSalah: "أذكار بعد الصلاة",
  generalDua: "الدعاء العام", tap: "اضغط", left: "متبقي",
  completed: "مكتمل", comeBackTomorrow: "عد غداً لكسب المزيد من النقاط",
  independentCategories: "كل فئة مستقلة — أكمل أي فئة للمكافأة",
  repeatableDaily: "أكمل الخطوات بشكل مستقل • قابل للتكرار يومياً",
  step: "خطوة", duas: "أدعية", markComplete: "إكمال الكل",
  rank: "المرتبة", points: "نقاط", streak: "تتابع",
  shareWithCommunity: "شارك شيئاً مع المجتمع...",
  communityRefresh: "تحديث",
  communityFeedLimit: "عرض أحدث {count} منشورات",
  communityEmpty: "لا توجد منشورات بعد. كن أول من يشارك!",
  communityLoadError: "تعذّر تحميل المنشورات.",
  communityRetry: "إعادة المحاولة",
  communityLoginRequired: "يرجى تسجيل الدخول أولاً",
  communityProfileLoading: "جارٍ تحميل الملف الشخصي...",
  communityContentRequired: "يرجى كتابة شيء ما",
  communityContentTooLong: "المنشورات محدودة بـ 500 حرف",
  communityCreated: "تمت مشاركة المنشور",
  communityUpdated: "تم تحديث المنشور",
  communityDeleted: "تم حذف المنشور",
  communityCreateFailed: "تعذّر مشاركة المنشور",
  communityUpdateFailed: "تعذّر تحديث المنشور",
  communityDeleteFailed: "تعذّر حذف المنشور",
  communityEdit: "تعديل",
  communityDelete: "حذف",
  communitySave: "حفظ",
  communityCancel: "إلغاء",
  communityDeletePostTitle: "حذف هذا المنشور؟",
  communityDeletePostBody: "لا يمكن التراجع عن هذا الإجراء.",
  communityLike: "إعجاب",
  communityUnlike: "إلغاء الإعجاب",
  communityLikes: "{count} إعجاب",
  communityComments: "{count} تعليقات",
  communityAddComment: "إضافة تعليق",
  communityCommentPlaceholder: "اكتب تعليقاً...",
  communityCommentSubmit: "نشر",
  communityCommentRequired: "يرجى كتابة تعليق",
  communityCommentTooLong: "التعليقات محدودة بـ 300 حرف",
  communityCommentAdded: "تمت إضافة التعليق",
  communityCommentDeleted: "تم حذف التعليق",
  communityDefaultAuthor: "مستخدم",
  communityCommentFailed: "تعذّر حفظ التعليق",
  communityDeleteCommentTitle: "حذف هذا التعليق؟",
  communityDeleteCommentBody: "لا يمكن التراجع عن هذا الإجراء.",
  communityReport: "إبلاغ",
  communityReportTitle: "الإبلاغ عن هذا المنشور",
  communityReportReason: "السبب",
  communityReportDetails: "التفاصيل (اختياري)",
  communityReportReasonSpam: "رسائل مزعجة",
  communityReportReasonAbuse: "إساءة أو تحرش",
  communityReportReasonInappropriate: "محتوى غير مناسب",
  communityReportReasonOther: "سبب آخر",
  communityReportSubmit: "إرسال البلاغ",
  communityReportConfirmBody: "إرسال هذا البلاغ إلى المشرفين؟",
  communityReportSent: "تم إرسال البلاغ",
  communityReportDuplicate: "لقد أبلغت عن هذا المنشور بالفعل",
  communityReportFailed: "تعذّر إرسال البلاغ",
  communityReportDetailsTooLong: "التفاصيل محدودة بـ 300 حرف",
  communityNotOwner: "يمكنك تعديل منشوراتك فقط",
  communityBusy: "يرجى الانتظار...",
  communityLikeFailed: "تعذّر تسجيل الإعجاب",
  communityUnlikeFailed: "تعذّر إلغاء الإعجاب",
  communityTimeNow: "الآن",
  communityTimeMinutes: "منذ {count} دقيقة",
  communityTimeHours: "منذ {count} ساعة",
  communityTimeDays: "منذ {count} يوم",
  signIn: "تسجيل الدخول", signOut: "تسجيل الخروج", welcomeTo: "مرحباً بك في غولدن آخرة",
  signInToTrack: "سجل الدخول لتتبع تقدمك والتنافس مع الآخرين",
  signInWithGoogle: "تسجيل الدخول بجوجل",
  referralCode: "رمز الإحالة", inviteFriends: "ادعُ أصدقاءك واكسب!",
  shareInviteLink: "مشاركة رابط الدعوة", sasForFriend: "100 نقطة SAS لكل صديق ينضم!",
  yourInviteLink: "رابط الدعوة الخاص بك",
  statistics: "الإحصائيات", weeklyScore: "النتيجة الأسبوعية", totalScore: "النتيجة الإجمالية",
  azkarStreak: "تتابع الأذكار", quranStreak: "تتابع القرآن",
  totalStreakLabel: "إجمالي التتابع", salahStreak: "تتابع الصلاة",
  language: "اللغة", chooseLanguage: "اختر لغتك المفضلة",
  details: "التفاصيل",
  english: "English", arabic: "العربية", pts: "نقاط",
  loading: "جاري التحميل...",
  fajr: "الفجر", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء",
  loginRequired: "تسجيل الدخول مطلوب", loginToAccess: "يرجى تسجيل الدخول للوصول إلى هذه الميزة",
  notifications: "الإشعارات",
  notificationSettings: "إعدادات الإشعارات",
  notificationSettingsHelp: "اختر التذكيرات المحلية التي ترغب في تلقيها",
  permissionGranted: "مسموح",
  permissionDefault: "لم يُطلب بعد",
  permissionDenied: "محجوب",
  permissionUnsupported: "غير مدعوم",
  notificationPermissionHelp: "فعّل إشعارات المتصفح لتلقي التذكيرات المحلية.",
  notificationPermissionDenied: "تم رفض الإذن",
  notificationPermissionDeniedHelp: "الإشعارات محجوبة في إعدادات المتصفح. اسمح بها هناك لاستخدام التذكيرات.",
  notificationUnsupportedHelp: "هذا المتصفح لا يدعم الإشعارات المحلية.",
  allowReminders: "السماح بالتذكيرات",
  enableNotifications: "تفعيل الإشعارات",
  masterSwitch: "التبديل الرئيسي",
  enableAllReminders: "تشغيل أو إيقاف جميع التذكيرات المحلية",
  remindMe: "ذكرني",
  minsBefore: "دقيقة قبل",
  quietHours: "ساعات الهدوء",
  quietHoursHelp: "تأجيل التذكيرات التي تقع داخل هذا الوقت",
  quietHoursStart: "البداية",
  quietHoursEnd: "النهاية",
  azkarReminders: "تذكيرات الأذكار",
  nightAzkar: "أذكار النوم",
  dailyChallengeReminder: "تذكير تحدي اليوم",
  learningGoalReminder: "تذكير هدف التعلم",
  reminderTime: "وقت التذكير",
  prayerReminders: "تذكيرات الصلاة",
  prayerRemindersHelp: "تُدار من إعدادات أوقات الصلاة الحالية",
  localNotificationNotice: "تُجدول التذكيرات على هذا الجهاز أثناء فتح التطبيق. ليست إشعارات دفع في الخلفية ولا يُضمن وصولها عند إغلاق المتصفح أو التطبيق.",
  remindersEnabled: "التذكيرات مفعّلة",
  remindersDisabled: "التذكيرات معطّلة",
  admin: "الإدارة",
  adminDashboard: "لوحة الإدارة",
  adminOverview: "نظرة عامة",
  adminForbidden: "مخصص للمسؤولين فقط",
  adminAccessHelp: "لا يملك حسابك صلاحية الإدارة. تُفرض القواعد على مستوى قاعدة البيانات حتى لو تم تجاوز الواجهة.",
  adminNavOverview: "نظرة عامة",
  adminNavAnalytics: "التحليلات",
  adminNavUsers: "المستخدمون",
  adminNavFeedback: "الملاحظات",
  adminNavContent: "المحتوى التعليمي",
  adminNavModeration: "الإشراف",
  adminNavAnnouncements: "الإعلانات",
  adminWelcome: "الإدارة",
  adminTrustedRoleNotice: "تأتي صلاحية الإدارة من حقل users/{uid}.role الموثوق. لا يمكن تغيير الأدوار من داخل التطبيق.",
  adminMetricVisitors: "الزوار",
  adminMetricUniqueVisitors: "الزوار الفريدون",
  adminMetricRegisteredUsers: "المستخدمون المسجلون",
  adminMetricActiveUsers: "المستخدمون النشطون اليوم",
  adminMetricViewers: "قرّاء المحتوى",
  adminMetricPageViews: "مشاهدات الصفحات",
  adminMetricFeatureViews: "مشاهدات الميزات",
  adminMetricEngagement: "أحداث التفاعل",
  adminNewUsers: "مستخدمون جدد (٣٠ يومًا)",
  adminDefinitions: "تعريفات المقاييس",
  adminVisitorDefinition: "الزوار: جلسات متصفح مختلفة سجلت حدثًا مقيسًا واحدًا على الأقل.",
  adminUniqueDefinition: "الزوار الفريدون: معرفات مستخدمين مسجلين مختلفة، أو جلسات مجهولة عند عدم تسجيل الدخول.",
  adminRegisteredDefinition: "المستخدمون المسجلون: مستندات مجموعة users. ليسوا بالضرورة نشطين.",
  adminActiveDefinition: "المستخدمون النشطون اليوم: معرفات مستخدمين مختلفة لديها حدث مقيس خلال آخر ٢٤ ساعة.",
  adminViewerDefinition: "قرّاء المحتوى: جلسات مختلفة فتحت مقالًا تعليميًا.",
  adminPageViewDefinition: "مشاهدات الصفحات: أحداث الصفحات المقيسة، بما في ذلك المشاهدات المتكررة من الجلسة نفسها.",
  adminNotMeasurable: "غير قابل للقياس",
  adminLoadError: "تعذّر تحميل هذه المعلومات. يُرجى المحاولة مرة أخرى.",
  adminActionError: "تعذّر حفظ هذا التغيير. يُرجى المحاولة مرة أخرى.",
  adminUnknown: "غير معروف",
  adminUnavailable: "غير متاح",
  adminPermissionDenied: "تم رفض الوصول بواسطة قواعد Firestore. يجب على مالك المشروع نشر القواعد الحالية.",
  adminSignInRequired: "انتهت جلستك. يُرجى تسجيل الدخول مرة أخرى.",
  adminUnavailableError: "Firestore غير متاح مؤقتًا. يُرجى المحاولة مرة أخرى.",
  adminIndexError: "مطلوب فهرس Firestore مفقود. اطلب من مالك المشروع إنشاءه.",
  adminOverviewPartialError: "تعذّر تحميل بعض أقسام اللوحة. الأرقام المتاحة أدناه محدثة.",
  adminActivityUnavailable: "آخر نشاط غير متاح لأنه تعذّر قراءة أحداث التحليلات.",
  adminTrafficNotMeasurable: "لا نجمع مصدر الزيارة أو البيانات الديموغرافية؛ لا توجد تحليلات مدفوعة أو ملفات شخصية.",
  adminPrivateDataNotice: "لا تقرأ هذه اللوحة المذكرات الخاصة أو الملاحظات أو تفاصيل التقدم أو كلمات المرور أو الرموز.",
  adminTopPages: "أكثر الصفحات",
  adminTopFeatures: "أكثر الميزات",
  adminDailyViews: "مشاهدات الصفحات يوميًا (UTC، آخر ١٤ يومًا)",
  adminNoAnalytics: "لا توجد أحداث تحليلات بعد",
  adminAnalyticsLimit: "تُقرأ أحدث ٢٠٠٠ سجل مخزن فقط. الأرقام من أحداث Firestore الفعلية.",
  adminUsersTitle: "إدارة المستخدمين",
  adminUsersHelp: "دليل للقراءة فقط للحقول الأساسية. لا يمكن تعديل الأدوار أو البيانات الخاصة من هنا.",
  adminSearchUsers: "ابحث بالاسم أو البريد",
  adminNoUsers: "لا يوجد مستخدمون",
  adminJoined: "تاريخ الانضمام",
  adminRole: "الدور",
  adminRoleUser: "مستخدم",
  adminRoleAdmin: "مسؤول",
  adminLastActivity: "آخر نشاط مقيس",
  adminFeedbackTitle: "إدارة الملاحظات",
  adminFeedbackHelp: "راجع ملاحظات المجتمع. الملاحظات الداخلية مرئية للمسؤولين فقط.",
  adminMyFeedback: "ملاحظاتي",
  adminSubmitFeedback: "إرسال ملاحظة",
  adminFeedbackSubject: "العنوان",
  adminFeedbackMessage: "الرسالة",
  adminFeedbackCategory: "النوع",
  adminFeedbackSent: "شكرًا لك. تم إرسال ملاحظتك.",
  adminNoFeedback: "لا توجد ملاحظات بعد",
  adminFeedbackStatus: "الحالة",
  adminFeedbackResponse: "رد الإدارة",
  adminInternalNotes: "ملاحظات داخلية",
  adminAddNote: "إضافة ملاحظة داخلية",
  adminNote: "الملاحظة",
  adminSave: "حفظ",
  adminUpdate: "تحديث",
  adminChooseStatus: "اختر الحالة",
  adminNew: "جديد",
  adminReportBug: "بلاغ عن خطأ",
  adminSuggestion: "اقتراح",
  adminGeneralFeedback: "ملاحظة عامة",
  adminQuestion: "سؤال",
  adminFeatureRequest: "طلب ميزة",
  adminContentCorrection: "تصحيح محتوى إسلامي",
  educationTitle: "التعليم الإسلامي",
  educationHelp: "مقالات ونصائح ودروس ومراجع ينشرها المسؤولون.",
  educationSearch: "ابحث في المحتوى المنشور",
  educationAllTypes: "كل الأنواع",
  educationAllCategories: "كل التصنيفات",
  educationNoContent: "لا يوجد محتوى منشور",
  educationRead: "اقرأ المقال",
  educationReference: "المرجع",
  educationNotice: "النص التعليمي كتبه المسؤولون وليس فتوى. لا يتحقق التطبيق من صحة الاقتباسات أو درجتها.",
  educationBack: "العودة للتعليم",
  educationUnavailable: "هذا المقال غير متاح.",
  adminContentTitle: "المحتوى التعليمي",
  adminContentHelp: "الصق النص واحفظ مسودة ثم انشرها عند الجاهزية. لا تظهر المسودات والمؤرشفة للمستخدمين العاديين.",
  adminNewContent: "محتوى جديد",
  adminEditContent: "تعديل المحتوى",
  adminContentType: "نوع المحتوى",
  adminContentCategory: "التصنيف",
  adminContentTitleField: "العنوان",
  adminContentDescription: "وصف مختصر",
  adminContentBody: "المحتوى",
  adminContentReference: "المرجع (اختياري)",
  adminCoverUrl: "رابط صورة غلاف HTTPS (اختياري)",
  adminPreview: "معاينة",
  adminSaveDraft: "حفظ مسودة",
  adminPublish: "نشر",
  adminUnpublish: "إلغاء النشر",
  adminArchive: "أرشفة",
  adminStatus: "الحالة",
  adminPublished: "منشور",
  adminDraft: "مسودة",
  adminArchived: "مؤرشف",
  adminModerationTitle: "إشراف المجتمع",
  adminModerationHelp: "بلاغات مفتوحة مع معاينة المنشور. تتطلب الإجراءات المدمرة تأكيدًا ويُسجل القرار حيث تسمح القواعد بذلك.",
  adminReports: "البلاغات",
  adminNoReports: "لا توجد بلاغات",
  adminReportReason: "السبب",
  adminReportDetails: "التفاصيل",
  adminReporter: "المُبلّغ",
  adminPost: "المنشور",
  adminDecision: "القرار",
  adminResolution: "ملاحظة القرار",
  adminReview: "تمت المراجعة",
  adminDismiss: "مرفوض",
  adminActioned: "تم اتخاذ إجراء",
  adminDeletePost: "حذف المنشور المُبلّغ",
  adminConfirmDeletePost: "حذف هذا المنشور؟ لا يمكن التراجع عن ذلك.",
  adminReportUpdated: "تم تسجيل قرار البلاغ.",
  adminAnnouncementsTitle: "الإعلانات",
  adminAnnouncementsHelp: "انشر إعلانات وتذكيرات داخل التطبيق. ليست إشعارات دفع في الخلفية.",
  adminNewAnnouncement: "إعلان جديد",
  adminAnnouncementTitle: "العنوان",
  adminAnnouncementBody: "الرسالة",
  adminAnnouncementType: "النوع",
  adminAnnouncementReminder: "تذكير",
  adminAnnouncement: "إعلان",
  adminPublishedAnnouncements: "الإعلانات",
  adminNoAnnouncements: "لا توجد إعلانات",
  adminInAppNotice: "داخل التطبيق فقط — ليست إشعار دفع للجهاز.",
  adminNotificationLink: "إعدادات التذكير المحلي",
  adminLocalOnly: "تذكيرات الصلاة والعادات تعمل محليًا أثناء فتح التطبيق.",
  contentTypeTip: "نصيحة",
  contentTypeQa: "سؤال وجواب",
  contentTypeLesson: "درس",
  contentTypeReminder: "تذكير",
  contentTypeAnnouncement: "إعلان",
  contentTypeQuranStudy: "دراسة القرآن",
  contentTypeHadithStudy: "دراسة الحديث",
  contentTypeArticle: "مقال",
  adminCategoryAqidah: "العقيدة",
  adminCategoryQuran: "القرآن",
  adminCategoryHadith: "الحديث",
  adminCategoryWorship: "العبادة",
  adminCategorySeerah: "السيرة",
  adminCategoryManners: "الأخلاق",
  adminCategoryGeneral: "عام",
  addisAbaba: "أديس أبابا",
};

// ─── Afan Oromo (om) ───
const om: Translations = {
  ...en,
  home: "Mana", quran: "Qur'aana", azkar: "Azkaara", leaderboard: "Dorgommii",
  community: "Hawaasa", profile: "Profaayilii",
  search: "Barbaadi", settings: "Qindaa'ina", cancel: "Dhiisi",
  assalamuAlaikum: "Assalamu Aleykum", dailyStreak: "Guyyaa Itti Fufaa!",
  days: "guyyaa", sasPoints: "Qabxii SAS", totalSAS: "Waliigala SAS",
  prayerTimes: "Yeroo Salaataa", nextPrayer: "Salaata Itti Aanu",
  quickActions: "Tarkaanfii Ariifataa", readQuran: "Qur'aana Dubbisi",
  quranGoal: "Galma Qur'aanaa", dailyDhikr: "Zikiraa Guyyaa",
  rankings: "Tartiiba", qibla: "Qiblaa", findQibla: "Kallattii Ka'abaa Barbaadi",
  hijriCalendar: "Kalandara Hijraa", islamicDates: "Guyyoota Islaamaa",
  duaLibrary: "Maktaba Du'aa'aa", digitalTasbih: "Tasbiih Dijitaalaa",
  dailyReminder: "Yaadachiisa Guyyaa", keepBuilding: "Aakhira kee ijaari",
  away: "hafee", back: "Duubatti",
  surah: "Suuraa", page: "Fuula", juz: "Juz'i", verses: "aayaawwan",
  searchSurah: "Suuraa barbaadi...", memorization: "Qara'iinsa",
  bookmarks: "Mallattoo", notes: "Yaadota", bookmarksAndNotes: "Mallattoofi Yaadota",
  signIn: "Seeni", signOut: "Ba'i", welcomeTo: "Baga Dhuftan",
  signInToTrack: "Seeni adeemsa kee hordofuuf", signInWithGoogle: "Google'n Seeni",
  language: "Afaan", chooseLanguage: "Afaan filadhu",
  english: "Afaan Inglizii", arabic: "Afaan Arabaa",
  loading: "Fe'aa jira...", pts: "qab",
  fajr: "Fajrii", dhuhr: "Duhrii", asr: "'Asrii", maghrib: "Magriibii", isha: "'Ishaa'ii",
  morningAzkar: "Azkaara Waaree Dura", eveningAzkar: "Azkaara Galgalaa",
  sleepAzkar: "Azkaara Hirribaa", afterSalah: "Erga Salaataa",
  generalDua: "Du'aa'a Waliigalaa", tap: "Tuqi", left: "hafee",
  completed: "Xumurame", comeBackTomorrow: "Boru deebi'i",
  independentCategories: "Kutaa hunduu of danda'a", step: "Tarkaanfii", duas: "du'aa'",
  rank: "Sadarkaa", points: "qabxii", streak: "itti fufaa",
  shareWithCommunity: "Hawaasa waliin qoodi...",
  islamicEducation: "Barnoota Islaamaa", learningProgress: "Adeemsa Baruu",
  dailyChallenges: "Shookokaa Guyyaa", personalJournal: "Jurnaalii Dhuunfaa",
  notifications: "Beeksisa", addisAbaba: "Finfinnee",
  retry: "Irra deebi'i", loadFailed: "Fe'uu hin dandeenye. Irra deebi'i yaali.",
  signInToViewProgress: "Adeemsa kee ilaaluuf seeni.",
  statistics: "Istaatistiksii",
  inviteFriends: "Hiriyoota Afeeri & Badhaasa Argadhu!",
  shareInviteLink: "Liinkii Afeerraa Qoodi",
  sasForFriend: "Hiriyaan tokko yoo makame qabxii SAS 100 argatta!",
  yourInviteLink: "Liinkii afeerraa kee",
  sasDerivedLabel: "SAS Hojiirratti Hundaa'e",
  sasPreliminary: "Qabxii galmeewwan herrega kee irraa argame.",
  sasQuranGoalDaily: "Galma Qur'aanaa Guyyaa",
  sasAzkarMorning: "Azkaara",
  sasDailyChallenge: "Qormaata Guyyaa",
  sasInviteFriend: "Afeerraa hiriyootaa",
  yourRank: "Sadarkaa Kee",
  sasGuestNote: "Qabxii SAS kee ilaaluuf seeni.",
  sasUnavailable: "Odeeffannoon SAS amma hin argamu.",
  sasActivity: "Sochii SAS",
  structuredLearning: "Barnoota qindaa'aa",
  duaLibrarySub: "Du'aa'ii fi Azkaara",
  digitalTasbihSub: "Tasbiihii lakkaa'uuf",
  todaysChallenges: "Qormaata har'aa",
  learningDashboard: "Gabatee Barnootaa",
  adminFeedbackTitle: "Yaadaafi Qeeqa",
  adminFeedbackHelp: "Yaada keessan nuuf ergaa",
  offlineReady: "Intarneetii malee qophii dha",
  offlineNotReady: "Buufachuun barbaachisa",
  downloadForOffline: "Intarneetii malee buufadhu",
  playAudio: "Taphachiisi", pauseAudio: "Dhaabi",
  selectReciter: "Qara'aa Filadhu",
  repeatOff: "Irra deebiin cufaa",
  bookmarkSaved: "Mallattoon olkaa'ameera",
  bookmarkRemoved: "Mallattoon haqameera",
  noteSaved: "Yaadannoon olkaa'ameera",
  noteDeleted: "Yaadannoon haqameera",
  ayah: "Aayaa",
  communityAddComment: "Yaada dabali",
  communityCommentPlaceholder: "Yaada barreessi...",
  communityCommentSubmit: "Ergi",
  communityLikes: "{count} jaallatame",
  communityComments: "{count} yaada",
  communityLike: "Jaalladhu", communityUnlike: "Jaallachuu dhiisi",
  communityEdit: "Gulaali", communityDelete: "Haqi",
  communityReport: "Gabaasi",
  communityEmpty: "Barreeffamni hawaasaa amma hin jiru.",
  communityLoginRequired: "Hirmaachuuf seeni.",
  communityRefresh: "Haaromsuu",
  communityCreated: "Maxxansameera!",
  communityUpdated: "Haaromfameera!",
  communityDeleted: "Haqameera!",
  communityCommentAdded: "Yaadni dabalameera!",
  adminPublishedAnnouncements: "Beeksisaalee",
  adminAnnouncement: "Beeksisa",
  adminAnnouncementReminder: "Yaadachiisa",
  adminInAppNotice: "Appii keessatti",
  adminNotificationLink: "Beeksisa hunda ilaali",
};

// ─── Amharic (am) ───
const am: Translations = {
  ...en,
  home: "መነሻ", quran: "ቁርዓን", azkar: "አዝካር", leaderboard: "ደረጃ ሰሌዳ",
  community: "ማህበረሰብ", profile: "መገለጫ",
  search: "ፈልግ", settings: "ቅንብሮች", cancel: "ሰርዝ",
  assalamuAlaikum: "አሰላሙ ዓለይኩም", dailyStreak: "ተከታታይ ቀናት!",
  days: "ቀናት", sasPoints: "SAS ነጥቦች", totalSAS: "ጠቅላላ SAS",
  prayerTimes: "የሰሎት ጊዜያት", nextPrayer: "ቀጣይ ሰሎት",
  quickActions: "ፈጣን እርምጃዎች", readQuran: "ቁርዓን አንብብ",
  quranGoal: "የቁርዓን ግብ", dailyDhikr: "ዕለታዊ ዚክር",
  rankings: "ደረጃዎች", qibla: "ቂብላ", findQibla: "የካዕባ አቅጣጫ ፈልግ",
  hijriCalendar: "ሂጅሪ ቀን መቁጠሪያ", islamicDates: "እስላማዊ ቀናት",
  duaLibrary: "የዱዓ ቤተ-መጽሐፍ", digitalTasbih: "ዲጂታል ተስቢህ",
  dailyReminder: "ዕለታዊ ማስታወሻ", keepBuilding: "አኺራህን ምነጥ",
  away: "ቀርቷል", back: "ተመለስ",
  surah: "ሱራ", page: "ገጽ", juz: "ጁዝ", verses: "አንቀጾች",
  searchSurah: "ሱራ ፈልግ...", memorization: "ሙከራ",
  bookmarks: "ምልክቶች", notes: "ማስታወሻዎች", bookmarksAndNotes: "ምልክቶችና ማስታወሻዎች",
  signIn: "ግባ", signOut: "ውጣ", welcomeTo: "እንኳን ደህና መጡ",
  signInToTrack: "ሂደትዎን ለመከታተል ግቡ", signInWithGoogle: "በGoogle ይግቡ",
  language: "ቋንቋ", chooseLanguage: "ቋንቋ ምረጥ",
  english: "እንግሊዝኛ", arabic: "አረብኛ",
  loading: "በመጫን ላይ...", pts: "ነጥ",
  fajr: "ፈጅር", dhuhr: "ዙሀር", asr: "ዓሰር", maghrib: "መግሪብ", isha: "ዒሻ",
  morningAzkar: "የጥዋት አዝካር", eveningAzkar: "የምሽት አዝካር",
  sleepAzkar: "የእንቅልፍ አዝካር", afterSalah: "ከሰሎት በኋላ",
  generalDua: "ጠቅላላ ዱዓ", tap: "ንኪ", left: "ቀርቷል",
  completed: "ተጠናቋል", comeBackTomorrow: "ነገ ተመለስ",
  independentCategories: "እያንዳንዱ ምድብ ነጻ ነው", step: "ደረጃ", duas: "ዱዓዎች",
  rank: "ደረጃ", points: "ነጥቦች", streak: "ተከታታይ",
  shareWithCommunity: "ከማህበረሰቡ ጋር አጋሩ...",
  islamicEducation: "እስላማዊ ትምህርት", learningProgress: "የትምህርት ሂደት",
  dailyChallenges: "ዕለታዊ ፈተናዎች", personalJournal: "የግል ማስታወሻ ደብተር",
  notifications: "ማሳወቂያዎች", addisAbaba: "አዲስ አበባ",
  retry: "እንደገና ሞክር", loadFailed: "መጫን አልተሳካም። እንደገና ሞክር።",
  signInToViewProgress: "ሂደትዎን ለማየት ይግቡ።",
  statistics: "ስታቲስቲክስ",
  inviteFriends: "ጓደኞችን ይጋብዙ እና ይሸለሙ!",
  shareInviteLink: "የግብዣ አገናኝ አጋራ",
  sasForFriend: "ለሚቀላቀል እያንዳንዱ ጓደኛ 100 የSAS ነጥቦች!",
  yourInviteLink: "የእርስዎ የግብዣ አገናኝ",
  sasDerivedLabel: "በእንቅስቃሴ ላይ የተመሰረተ SAS",
  sasPreliminary: "በመለያዎ ውስጥ ካሉ ተግባራት የተሰላ ነጥብ።",
  sasQuranGoalDaily: "የቁርዓን ዕለታዊ ግብ",
  sasAzkarMorning: "አዝካር",
  sasDailyChallenge: "ዕለታዊ ፈተና",
  sasInviteFriend: "የጓደኛ ግብዣዎች",
  yourRank: "ደረጃዎ",
  sasGuestNote: "የSAS ነጥብዎን ለማየት ይግቡ።",
  sasUnavailable: "የSAS መረጃ በአሁኑ ጊዜ አይገኝም።",
  sasActivity: "የSAS እንቅስቃሴ",
  structuredLearning: "የተደራጀ ትምህርት",
  duaLibrarySub: "ዱዓ እና አዝካር",
  digitalTasbihSub: "ዲጂታል ዚክር መቁጠሪያ",
  todaysChallenges: "የዛሬ ፈተናዎች",
  learningDashboard: "የትምህርት ዳሽቦርድ",
  adminFeedbackTitle: "አስተያየት",
  adminFeedbackHelp: "ሀሳብዎን ያካፍሉን",
  offlineReady: "ያለ ኢንተርኔት ዝግጁ ነው",
  offlineNotReady: "ማውረድ ያስፈልጋል",
  downloadForOffline: "ያለ ኢንተርኔት አውርድ",
  playAudio: "አጫውት", pauseAudio: "አቁም",
  selectReciter: "ቃሪእ ምረጥ",
  repeatOff: "ድግግሞሽ ጠፍቷል",
  bookmarkSaved: "ምልክት ተቀምጧል",
  bookmarkRemoved: "ምልክት ተሰርዟል",
  noteSaved: "ማስታወሻ ተቀምጧል",
  noteDeleted: "ማስታወሻ ተሰርዟል",
  ayah: "አያ",
  communityAddComment: "አስተያየት ስጥ",
  communityCommentPlaceholder: "አስተያየት ጻፍ...",
  communityCommentSubmit: "ላክ",
  communityLikes: "{count} መውደዶች",
  communityComments: "{count} አስተያየቶች",
  communityLike: "ውደድ", communityUnlike: "መውደድ አቁም",
  communityEdit: "አስተካክል", communityDelete: "ሰርዝ",
  communityReport: "ሪፖርት አድርግ",
  communityEmpty: "እስካሁን ምንም ልጥፎች የሉም።",
  communityLoginRequired: "ለመሳተፍ ይግቡ።",
  communityRefresh: "አድስ",
  communityCreated: "ተለጥፏል!",
  communityUpdated: "ተሻሽሏል!",
  communityDeleted: "ተሰርዟል!",
  communityCommentAdded: "አስተያየት ታክሏል!",
  adminPublishedAnnouncements: "ማስታወቂያዎች",
  adminAnnouncement: "ማስታወቂያ",
  adminAnnouncementReminder: "ማሳሰቢያ",
  adminInAppNotice: "በመተግበሪያ ውስጥ",
  adminNotificationLink: "ሁሉንም ማሳወቂያዎች ይመልከቱ",
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem("app-lang");
    if (saved === "ar" || saved === "om" || saved === "am") return saved as Lang;
    return "en";
  });

  const handleSetLang = (l: Lang) => {
    setLang(l);
    localStorage.setItem("app-lang", l);
  };

  const t = lang === "ar" ? ar : lang === "om" ? om : lang === "am" ? am : en;
  const dir = lang === "ar" ? "rtl" : "ltr";

  return (
    <LanguageContext.Provider value={{ lang, setLang: handleSetLang, t, dir }}>
      <div dir={dir}>{children}</div>
    </LanguageContext.Provider>
  );
}
