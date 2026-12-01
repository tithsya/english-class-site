/* ============================================================
   SITE SETTINGS  ·  the only file you need to edit after setup
   ============================================================ */
window.SITE = {
  // 1) Paste the Web app URL from Google Apps Script here (see SETUP-GUIDE.html, Step 2).
  //    While this is empty the site still works, but nothing is saved to your sheet.
  SCRIPT_URL: "https://script.google.com/macros/s/AKfycbwnyfkOWdF_wie_h6bHRvml2026nj0fr-tmmj8DDMiyu1X2X58j9DMfUL-NPv_86Ypw/exec",

  // 2) A secret word. It must be EXACTLY the same as KEY at the top of Code.gs.
  KEY: "english-classes",

  // Shown on the home page
  // 3) How the monthly points are earned. Only used to show the rules on the home page.
  //    Keep the numbers the same as the yellow cells on the Monthly sheet.
  RULES: { total: 10, timePts: 4, timeMin: 60, practicePts: 4, practiceN: 3, habitPts: 2, habitDays: 6, habitMin: 3 },

  // Classes shown in the check-in menu until the sheet answers (the sheet's Classes tab is the real list)
  CLASSES: ["7A1", "7B1", "7C1", "9B1"],

  TEACHER: "គ្រូ ហ៊ីង ទិត្យស្យា",
  SCHOOL: "វិទ្យាល័យទឹកល្អក់",

  // Sessions per week shown first on the grade pages (students can switch; 2 or 3)
  DEFAULT_SESSIONS: 2,

  // Teacher edit mode: the ✎ Edit button appears only when this student is checked in (the test student of class 7Z1).
  // Saving needs your GitHub token, so the check-in alone cannot change anything.
  ADMIN: { cls: "7Z1", id: "90001", repo: "tithsya/english-class-site", branch: "main" }
};
