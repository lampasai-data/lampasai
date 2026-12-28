import type { Lang } from "./index";

// Copy for the signed-in area that is not in the main i18n file: the profile
// page, the progress insights on the dashboard and the podium message.

export interface UserAreaStrings {
  profile: {
    title: string;
    subtitle: string;
    menu: string;
    photoTitle: string;
    addPhoto: string;
    changePhoto: string;
    removePhoto: string;
    photoSaved: string;
    photoRemoved: string;
    photoError: string;
    notAnImage: string;
    tooBig: string;
    cropTitle: string;
    cropHelp: string;
    zoom: string;
    cancel: string;
    save: string;
    saving: string;
    nameTitle: string;
    nameLabel: string;
    nameHint: string;
    nameSaved: string;
    nameInvalid: string;
    nameLocked: (date: string) => string;
    nameError: string;
    emailTitle: string;
    back: string;
    memberSince: (date: string) => string;
    accountTitle: string;
    dangerText: string;
    deleteItems: string[];
    dangerButton: string;
    deleteModalTitle: string;
    deleteActiveAccess: string;
    deleteTypeToConfirm: (word: string) => string;
    deleteConfirmWord: string;
    deleteConfirmButton: string;
    deleting: string;
    deleteError: string;
    planPro: string;
    prefsTitle: string;
    prefsLanguage: string;
    prefsLanguageHint: string;
    prefsTheme: string;
    prefsLight: string;
    prefsDark: string;
  };
  insights: {
    title: string;
    resultsTitle: string;
    coursesTitle: string;
    streak: (n: number) => string;
    answered: (n: number) => string;
    tileStreak: string;
    tileStreakValue: (n: number) => string;
    tileAnswered: string;
    tileSuccess: string;
    tileExams: string;
    tileBest: string;
    readinessTitle: string;
    readinessNone: string;
    readinessBasis: (n: number) => string;
    goal: (pct: number) => string;
    levelBuilding: string;
    levelOnTrack: string;
    levelReady: string;
    trendTitle: string;
    domainsTitle: string;
    domainsNeedMore: string;
    domainsWeakest: string;
    revise: string;
    nextStep: string;
    reviseNamed: (domain: string) => string;
    takeExam: string;
    answeredShort: (n: number) => string;
  };
  podium: {
    message: (name: string | null, rank: number, certName: string) => string;
    dismiss: string;
  };
  pdf: {
    title: string;
    answers: string;
    inline: string;
    end: string;
    explanations: string;
    byDomain: string;
    failed: string;
  };
  share: {
    button: string;
    title: string;
    help: string;
    download: string;
    shareNative: string;
    linkedin: string;
    linkedinHint: string;
    close: string;
    style: string;
    styles: { night: string; light: string; gradient: string };
    format: string;
    formats: { wide: string; square: string };
    showPerson: string;
    showDomains: string;
    cardExam: string;
    cardPoints: (points: string) => string;
    cardBest: string;
    cardCorrect: (score: number, total: number) => string;
    cardReached: (goal: number) => string;
    cardGoal: (goal: number) => string;
    cardFooter: string;
    shareText: (cert: string, pct: number) => string;
  };
  feedback: {
    openFeedback: string;
    openHelp: string;
    feedbackTitle: string;
    feedbackLead: string;
    kinds: { review: string; idea: string; problem: string };
    placeholders: { review: string; idea: string; problem: string };
    ratingLabel: string;
    helpTitle: string;
    helpLead: (email: string) => string;
    helpPlaceholder: string;
    messageLabel: string;
    send: string;
    sending: string;
    cancel: string;
    close: string;
    thanksFeedback: string;
    thanksHelp: string;
    invalid: string;
    rateLimited: string;
    error: string;
  };
  board: {
    subtitle: string;
    yourStanding: string;
    yourRank: string;
    gapToPodium: (points: number) => string;
    onPodium: string;
    leading: string;
    gapToLeader: (points: number) => string;
    rest: string;
    first: string;
  };
  examSetup: {
    summary: (questions: number, domains: number) => string;
    chooseDomains: string;
  };
  locked: {
    title: string;
    example: string;
    lead: string;
    bullets: string[];
    cta: string;
  };
  reviewLocked: {
    title: string;
    lead: string;
    bullets: string[];
    cta: string;
    sampleExplanation: string;
  };
}

export const USER_T: Record<Lang, UserAreaStrings> = {
  fr: {
    profile: {
      title: "Mon profil",
      subtitle: "Ces informations personnalisent l'espace personnel.",
      menu: "Mon profil",
      photoTitle: "Photo de profil",
      addPhoto: "Ajouter une photo",
      changePhoto: "Changer la photo",
      removePhoto: "Retirer la photo",
      photoSaved: "Photo enregistrée.",
      photoRemoved: "Photo retirée.",
      photoError: "Impossible d'enregistrer la photo. Merci de réessayer dans un instant.",
      notAnImage: "Ce fichier n'est pas une image (JPEG, PNG ou WebP).",
      tooBig: "Cette image est trop lourde (10 Mo maximum).",
      cropTitle: "Cadrer la photo",
      cropHelp: "Glisser l'image pour la déplacer, utiliser le curseur pour zoomer.",
      zoom: "Zoom",
      cancel: "Annuler",
      save: "Enregistrer",
      saving: "Enregistrement…",
      nameTitle: "Informations personnelles",
      nameLabel: "Prénom",
      nameHint: "Modifiable une fois par semaine. Il apparaît dans le classement.",
      nameSaved: "Prénom mis à jour.",
      nameInvalid: "Le prénom doit faire entre 1 et 40 caractères, sans lien ni adresse e-mail.",
      nameLocked: (d) => `Modifiable de nouveau à partir du ${d}.`,
      nameError: "Impossible de modifier le prénom. Merci de réessayer dans un instant.",
      emailTitle: "Adresse e-mail",
      back: "Retour à mes formations",
      memberSince: (d) => `Membre depuis ${d}`,
      accountTitle: "Compte",
      dangerText: "Seront effacés, sans retour possible :",
      deleteItems: [
        "Le profil : prénom, e-mail et photo",
        "Les accès aux certifications, même en cours",
        "Les réponses, les résultats d'examen et la place au classement",
        "La progression dans les formations",
        "Les classes rejointes et les copies rendues",
        "Les avis et messages envoyés depuis le site",
      ],
      dangerButton: "Supprimer mon compte",
      deleteModalTitle: "Supprimer définitivement le compte ?",
      deleteActiveAccess: "Attention, un accès en cours sera perdu :",
      deleteTypeToConfirm: (w) => `Pour confirmer, écrire ${w}`,
      deleteConfirmWord: "SUPPRIMER",
      deleteConfirmButton: "Supprimer définitivement",
      deleting: "Suppression…",
      deleteError: "Impossible de supprimer le compte. Merci de réessayer dans un instant.",
      planPro: "Compte Pro",
      prefsTitle: "Préférences",
      prefsLanguage: "Langue",
      prefsLanguageHint: "Pour le site, les formations et les e-mails.",
      prefsTheme: "Thème",
      prefsLight: "Clair",
      prefsDark: "Sombre",
    },
    insights: {
      title: "Ma préparation",
      resultsTitle: "Mes résultats",
      coursesTitle: "Mes certifications",
      streak: (n) => (n > 0 ? `Série : ${n} jour${n > 1 ? "s" : ""} d'affilée` : "Pas de série en cours"),
      answered: (n) => `${n} question${n > 1 ? "s" : ""} répondue${n > 1 ? "s" : ""}`,
      tileStreak: "Série en cours",
      tileStreakValue: (n) => `${n} jour${n > 1 ? "s" : ""}`,
      tileAnswered: "Questions répondues",
      tileSuccess: "Taux de réussite",
      tileExams: "Examens passés",
      tileBest: "Meilleur score",
      readinessTitle: "Niveau pour l'examen",
      readinessNone: "Un examen blanc permet de mesurer le niveau.",
      readinessBasis: (n) => `Moyenne ${n > 1 ? `des ${n} derniers examens` : "du dernier examen"}`,
      goal: (p) => `Objectif ${p} %`,
      levelBuilding: "Bases à consolider",
      levelOnTrack: "Sur la bonne voie",
      levelReady: "Objectif atteint",
      trendTitle: "Derniers examens",
      domainsTitle: "Réussite par domaine",
      domainsNeedMore: "Encore quelques questions pour afficher la réussite par domaine.",
      domainsWeakest: "À renforcer",
      revise: "Réviser",
      nextStep: "Prochaine étape",
      reviseNamed: (d) => `Réviser « ${d} »`,
      takeExam: "Passer un examen blanc",
      answeredShort: (n) => `${n} rép.`,
    },
    podium: {
      message: (name, rank, cert) =>
        `Bravo${name ? ` ${name}` : ""} ! ${rank === 1 ? "1re" : `${rank}e`} place du classement ${cert} ce mois-ci.`,
      dismiss: "Fermer",
    },
    pdf: {
      title: "Questions en PDF",
      answers: "Corrigé",
      inline: "Après chaque question",
      end: "À la fin",
      explanations: "Explications",
      byDomain: "Classer par rubrique",
      failed: "Le PDF n'a pas pu être créé. Réessayer dans un instant.",
    },
    share: {
      button: "Partager mon résultat",
      title: "Résultat",
      help: "Image à personnaliser et à publier.",
      download: "Télécharger l'image",
      shareNative: "Partager",
      linkedin: "Ouvrir LinkedIn",
      linkedinHint: "Sur LinkedIn, il reste à ajouter l'image téléchargée à la publication.",
      close: "Fermer",
      style: "Fond",
      styles: { night: "Nuit", light: "Clair", gradient: "Dégradé" },
      format: "Format",
      formats: { wide: "Paysage", square: "Carré" },
      showPerson: "Prénom et photo",
      showDomains: "Meilleures rubriques",
      cardExam: "Examen blanc",
      cardPoints: (p) => `${p} points`,
      cardBest: "Meilleures rubriques",
      cardCorrect: (s, t) => `${s} ${s > 1 ? "bonnes réponses" : "bonne réponse"} sur ${t}`,
      cardReached: (g) => `Objectif ${g} % atteint`,
      cardGoal: (g) => `Objectif : ${g} %`,
      cardFooter: "Examen blanc Lampas .ai · ne remplace pas l'examen officiel",
      shareText: (c, p) => `${p} % à un examen blanc ${c} sur Lampas .ai.`,
    },
    feedback: {
      openFeedback: "Donner mon avis",
      openHelp: "Besoin d'aide ?",
      feedbackTitle: "Chaque avis compte",
      feedbackLead: "Points forts, points gênants, idées pour la plateforme : tous les avis comptent.",
      kinds: { review: "Avis", idea: "Idée", problem: "Problème" },
      placeholders: {
        review: "Les points forts et les points faibles de Lampas .ai…",
        idea: "Une amélioration à proposer…",
        problem: "Décris ce qui ne fonctionne pas comme prévu…",
      },
      ratingLabel: "Note (facultatif)",
      helpTitle: "Besoin d'aide ?",
      helpLead: (e) => `Une question, un blocage ? La réponse arrivera par e-mail à ${e}.`,
      helpPlaceholder: "Décrire la question ou le problème…",
      messageLabel: "Message",
      send: "Envoyer",
      sending: "Envoi…",
      cancel: "Annuler",
      close: "Fermer",
      thanksFeedback: "Merci ! Le message est bien arrivé.",
      thanksHelp: "Message envoyé. La réponse arrivera par e-mail dès que possible.",
      invalid: "Le message doit faire entre 3 et 2000 caractères.",
      rateLimited: "Plusieurs messages déjà envoyés aujourd'hui. Merci de réessayer demain.",
      error: "Impossible d'envoyer le message. Merci de réessayer dans un instant.",
    },
    board: {
      subtitle: "Les meilleurs de la période, classés aux points d'examen blanc.",
      yourStanding: "Classement personnel",
      yourRank: "Rang",
      gapToPodium: (n) => `Plus que ${n} pt${n > 1 ? "s" : ""} pour entrer au podium`,
      onPodium: "Sur le podium. Bravo !",
      leading: "En tête du classement. Bravo !",
      gapToLeader: (n) => `${n} pt${n > 1 ? "s" : ""} derrière la première place`,
      rest: "Suite du classement",
      first: "1er",
    },
    examSetup: {
      summary: (q, d) =>
        `${q} question${q > 1 ? "s" : ""} · ${d === 0 ? "tous les domaines" : `${d} domaine${d > 1 ? "s" : ""}`}`,
      chooseDomains: "Domaines",
    },
    locked: {
      title: "Passer en mode Pro",
      example: "Exemple",
      lead: "Avec cette certification débloquée :",
      bullets: [
        "Toutes les questions et le mode examen",
        "Le niveau pour l'examen",
        "La réussite par domaine et les points à réviser",
      ],
      cta: "Passer en mode Pro",
    },
    reviewLocked: {
      title: "Découvrir la correction détaillée",
      lead: "Ici s'affiche seulement juste ou faux. En mode examen, chaque question s'ouvre avec sa correction :",
      bullets: [
        "L'explication de chaque question, pas seulement la bonne réponse",
        "Un filtre sur les erreurs pour réviser ce qui compte",
        "Une révision ciblée sur la rubrique la plus faible",
      ],
      cta: "Débloquer le mode examen",
      sampleExplanation: "Explication",
    },
  },
  en: {
    profile: {
      title: "My profile",
      subtitle: "This information personalises your space.",
      menu: "My profile",
      photoTitle: "Profile picture",
      addPhoto: "Add a picture",
      changePhoto: "Change picture",
      removePhoto: "Remove picture",
      photoSaved: "Picture saved.",
      photoRemoved: "Picture removed.",
      photoError: "The picture could not be saved. Please try again in a moment.",
      notAnImage: "This file is not an image (JPEG, PNG or WebP).",
      tooBig: "This image is too large (10 MB maximum).",
      cropTitle: "Frame your picture",
      cropHelp: "Drag the image to move it and use the slider to zoom.",
      zoom: "Zoom",
      cancel: "Cancel",
      save: "Save",
      saving: "Saving…",
      nameTitle: "Personal information",
      nameLabel: "First name",
      nameHint: "Can be changed once a week. Shown in the leaderboard.",
      nameSaved: "First name updated.",
      nameInvalid: "Your first name must be 1 to 40 characters, with no link or e-mail address.",
      nameLocked: (d) => `Can be changed again from ${d}.`,
      nameError: "The first name could not be changed. Please try again in a moment.",
      emailTitle: "E-mail address",
      back: "Back to my courses",
      memberSince: (d) => `Member since ${d}`,
      accountTitle: "Account",
      dangerText: "Will be erased, with no way back:",
      deleteItems: [
        "The profile: first name, e-mail and picture",
        "Access to certifications, even if still active",
        "Answers, exam results and leaderboard position",
        "Progress in the courses",
        "Classes joined and exam copies handed in",
        "Reviews and messages sent from the site",
      ],
      dangerButton: "Delete my account",
      deleteModalTitle: "Permanently delete the account?",
      deleteActiveAccess: "Warning, an active access will be lost:",
      deleteTypeToConfirm: (w) => `To confirm, type ${w}`,
      deleteConfirmWord: "DELETE",
      deleteConfirmButton: "Delete permanently",
      deleting: "Deleting…",
      deleteError: "The account could not be deleted. Please try again in a moment.",
      planPro: "Pro account",
      prefsTitle: "Preferences",
      prefsLanguage: "Language",
      prefsLanguageHint: "For the site, the courses and the e-mails.",
      prefsTheme: "Theme",
      prefsLight: "Light",
      prefsDark: "Dark",
    },
    insights: {
      title: "My preparation",
      resultsTitle: "My results",
      coursesTitle: "My certifications",
      streak: (n) => (n > 0 ? `Streak: ${n} day${n > 1 ? "s" : ""} in a row` : "No streak right now"),
      answered: (n) => `${n} question${n > 1 ? "s" : ""} answered`,
      tileStreak: "Current streak",
      tileStreakValue: (n) => `${n} day${n > 1 ? "s" : ""}`,
      tileAnswered: "Questions answered",
      tileSuccess: "Success rate",
      tileExams: "Exams taken",
      tileBest: "Best score",
      readinessTitle: "Exam readiness",
      readinessNone: "Take a mock exam to measure your level.",
      readinessBasis: (n) => `Average of your ${n > 1 ? `last ${n} exams` : "last exam"}`,
      goal: (p) => `Goal ${p}%`,
      levelBuilding: "Basics to strengthen",
      levelOnTrack: "On track",
      levelReady: "Goal reached",
      trendTitle: "Your latest exams",
      domainsTitle: "Success by domain",
      domainsNeedMore: "Answer a few more questions to see your success by domain.",
      domainsWeakest: "To strengthen",
      revise: "Revise",
      nextStep: "Next step",
      reviseNamed: (d) => `Revise "${d}"`,
      takeExam: "Take a mock exam",
      answeredShort: (n) => `${n} ans.`,
    },
    podium: {
      message: (name, rank, cert) =>
        `Well done${name ? ` ${name}` : ""}! You are ${rank === 1 ? "1st" : rank === 2 ? "2nd" : "3rd"} in the ${cert} leaderboard this month.`,
      dismiss: "Close",
    },
    pdf: {
      title: "Questions as a PDF",
      answers: "Answers",
      inline: "After each question",
      end: "At the end",
      explanations: "Explanations",
      byDomain: "Group by topic",
      failed: "The PDF could not be created. Please try again in a moment.",
    },
    share: {
      button: "Share my result",
      title: "Your result",
      help: "An image to customise and post.",
      download: "Download the image",
      shareNative: "Share",
      linkedin: "Open LinkedIn",
      linkedinHint: "On LinkedIn, add the downloaded image to your post.",
      close: "Close",
      style: "Background",
      styles: { night: "Night", light: "Light", gradient: "Gradient" },
      format: "Format",
      formats: { wide: "Landscape", square: "Square" },
      showPerson: "First name and picture",
      showDomains: "Best topics",
      cardExam: "Mock exam",
      cardPoints: (p) => `${p} points`,
      cardBest: "Best topics",
      cardCorrect: (s, t) => `${s} correct ${s === 1 ? "answer" : "answers"} out of ${t}`,
      cardReached: (g) => `${g}% goal reached`,
      cardGoal: (g) => `Goal: ${g}%`,
      cardFooter: "Lampas .ai mock exam · does not replace the official exam",
      shareText: (c, p) => `${p}% on a ${c} mock exam on Lampas .ai.`,
    },
    feedback: {
      openFeedback: "Give feedback",
      openHelp: "Need help?",
      feedbackTitle: "Your feedback matters",
      feedbackLead: "Tell us what you like, what bothers you, or what you would like to see on the platform.",
      kinds: { review: "Review", idea: "Idea", problem: "Problem" },
      placeholders: {
        review: "What you like, or not, about Lampas .ai…",
        idea: "An improvement you would like to see…",
        problem: "Describe what is not working as expected…",
      },
      ratingLabel: "Your rating (optional)",
      helpTitle: "Need help?",
      helpLead: (e) => `A question, something blocking you? Write to us: we reply by e-mail at ${e}.`,
      helpPlaceholder: "Tell us your question or your problem…",
      messageLabel: "Your message",
      send: "Send",
      sending: "Sending…",
      cancel: "Cancel",
      close: "Close",
      thanksFeedback: "Thank you! Your message reached us.",
      thanksHelp: "Message sent. We reply by e-mail as soon as possible.",
      invalid: "Your message must be 3 to 2000 characters long.",
      rateLimited: "You already sent several messages today. Please try again tomorrow.",
      error: "The message could not be sent. Please try again in a moment.",
    },
    board: {
      subtitle: "The best of the period, ranked by mock exam points.",
      yourStanding: "Your standing",
      yourRank: "Rank",
      gapToPodium: (n) => `Only ${n} pt${n > 1 ? "s" : ""} to reach the podium`,
      onPodium: "You are on the podium. Well done!",
      leading: "You lead the leaderboard. Well done!",
      gapToLeader: (n) => `${n} pt${n > 1 ? "s" : ""} behind first place`,
      rest: "The rest of the ranking",
      first: "1st",
    },
    examSetup: {
      summary: (q, d) =>
        `${q} question${q > 1 ? "s" : ""} · ${d === 0 ? "all domains" : `${d} domain${d > 1 ? "s" : ""}`}`,
      chooseDomains: "Domains",
    },
    locked: {
      title: "Go Pro",
      example: "Example",
      lead: "By unlocking this certification, you get:",
      bullets: [
        "Every question and the exam mode",
        "Your exam readiness",
        "Your success by domain and what to revise",
      ],
      cta: "Go Pro",
    },
    reviewLocked: {
      title: "Discover the detailed correction",
      lead: "Here you see whether you were right or wrong. In exam mode, every question opens with its correction:",
      bullets: [
        "The explanation of each question, not just the right answer",
        "A filter on your mistakes to revise what matters",
        "Targeted revision on your weakest domain",
      ],
      cta: "Unlock exam mode",
      sampleExplanation: "Explanation",
    },
  },
};
