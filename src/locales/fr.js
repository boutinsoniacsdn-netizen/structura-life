/* =============================================
   STRUCTURA LIFE
   015 - Dictionnaire français canadien
   ============================================= */

const fr = Object.freeze({

    /* APPLICATION */

    'app.name': 'Structura Life',
    'app.slogan': 'Ta vie. Ta structure. Tes règles.',
    'app.description': 'Organise, automatise et crée une vie qui te ressemble.',

    /* ACCESSIBILITÉ */

    'accessibility.skip': 'Aller au contenu principal',
    'accessibility.menu': 'Menu de navigation',
    'accessibility.openMenu': 'Ouvrir le menu',
    'accessibility.closeMenu': 'Fermer le menu',
    'accessibility.toggleMenu': 'Afficher ou masquer le menu',
    'accessibility.toggleTheme': 'Changer le thème',
    'accessibility.language': 'Choisir la langue',
    'accessibility.profile': 'Accéder à mon profil',

    /* COMMANDES COMMUNES */

    'common.save': 'Enregistrer',
    'common.cancel': 'Annuler',
    'common.close': 'Fermer',
    'common.delete': 'Supprimer',
    'common.edit': 'Modifier',
    'common.create': 'Créer',
    'common.add': 'Ajouter',
    'common.remove': 'Retirer',
    'common.confirm': 'Confirmer',
    'common.continue': 'Continuer',
    'common.back': 'Retour',
    'common.next': 'Suivant',
    'common.previous': 'Précédent',
    'common.finish': 'Terminer',
    'common.search': 'Rechercher',
    'common.filter': 'Filtrer',
    'common.sort': 'Trier',
    'common.settings': 'Paramètres',
    'common.loading': 'Chargement...',
    'common.retry': 'Réessayer',
    'common.yes': 'Oui',
    'common.no': 'Non',
    'common.all': 'Tout',
    'common.none': 'Aucun',
    'common.optional': 'Facultatif',
    'common.required': 'Obligatoire',
    'common.success': 'Opération réussie',
    'common.error': 'Une erreur est survenue',
    'common.empty': 'Aucun élément à afficher',
    'common.duplicate': 'Dupliquer',
    'common.archive': 'Archiver',
    'common.restore': 'Restaurer',
    'common.import': 'Importer',
    'common.export': 'Exporter',
    'common.download': 'Télécharger',
    'common.preview': 'Aperçu',
    'common.share': 'Partager',
    'common.select': 'Sélectionner',
    'common.selectAll': 'Tout sélectionner',
    'common.comingSoon': 'Bientôt disponible',

    /* NAVIGATION PUBLIQUE */

    'navigation.features': 'Fonctionnalités',
    'navigation.pillars': 'Les cinq piliers',
    'navigation.about': 'À propos',

    /* NAVIGATION PRIVÉE */

    'nav.home': 'Accueil',
    'nav.dashboard': 'Tableau de bord',
    'nav.today': "Aujourd’hui",
    'nav.calendar': 'Calendrier',
    'nav.tasks': 'Tâches',
    'nav.routines': 'Routines',
    'nav.automations': 'Automatisations',
    'nav.projects': 'Projets',
    'nav.finances': 'Finances',
    'nav.inventories': 'Inventaires',
    'nav.notes': 'Notes',
    'nav.pages': 'Pages',
    'nav.books': 'Livres',
    'nav.templates': 'Modèles',
    'nav.marketplace': 'Marketplace',
    'nav.publications': 'Publications',
    'nav.print': 'Impression',
    'nav.profile': 'Mon profil',
    'nav.settings': 'Paramètres',
    'nav.notifications': 'Notifications',
    'nav.logout': 'Déconnexion',
    'nav.workspace': 'Mon espace personnel',

    /* GROUPES DE NAVIGATION */

    'nav.groups.organize': 'Organiser',
    'nav.groups.automate': 'Automatiser',
    'nav.groups.create': 'Créer',
    'nav.groups.publish': 'Publier',
    'nav.groups.print': 'Imprimer',
    'nav.groups.finances': 'Mes finances',
    'nav.groups.kitchen': 'Ma cuisine',
    'nav.groups.house': 'Ma maison',
    'nav.groups.animals': 'Mes animaux',
    'nav.groups.family': 'Ma famille',
    'nav.groups.wellbeing': 'Mon bien-être',
    'nav.groups.vehicles': 'Mes véhicules',
    'nav.groups.documents': 'Mes documents',
    'nav.groups.account': 'Mon compte',

    /* NOUVELLES ENTRÉES DE NAVIGATION */

    'nav.planner': 'Planificateur intelligent',
    'nav.habits': 'Habitudes',
    'nav.resources': 'Ressources',
    'nav.availability': 'Disponibilités',
    'nav.constraints': 'Contraintes',
    'nav.priorities': 'Priorités',
    'nav.preferences': 'Préférences',
    'nav.suggestions': 'Suggestions',
    'nav.history': 'Historique',
    'nav.postponedTasks': 'Tâches reportées',

    'nav.income': 'Revenus',
    'nav.expenses': 'Dépenses',
    'nav.addExpense': 'Ajouter une dépense',
    'nav.addIncome': 'Ajouter un revenu',
    'nav.budgets': 'Budgets',
    'nav.savings': 'Épargne',
    'nav.debts': 'Dettes',
    'nav.financialProjects': 'Projets financiers',
    'nav.transactions': 'Transactions',

    'nav.kitchen': 'Ma cuisine intelligente',
    'nav.fridge': 'Mon frigo',
    'nav.freezer': 'Mon congélateur',
    'nav.pantry': 'Mon garde-manger',
    'nav.groceries': 'Liste d’épicerie',
    'nav.recipes': 'Recettes',
    'nav.cookbook': 'Structura Food Life',
    'nav.mealPlanner': 'Planificateur alimentaire',
    'nav.nutrition': 'Nutrition',

    'nav.house': 'Ma maison',
    'nav.houseDesigner': 'Ma maison 2D/3D',
    'nav.rooms': 'Pièces',
    'nav.furniture': 'Mobilier',
    'nav.houseInventory': 'Inventaire de la maison',
    'nav.houseMaintenance': 'Entretien de la maison',
    'nav.seasonalCleaning': 'Ménage saisonnier',

    'nav.animals': 'Mes animaux',
    'nav.animalProfiles': 'Fiches animales',
    'nav.animalTasks': 'Tâches animalières',
    'nav.animalFood': 'Nourriture',
    'nav.animalSupplies': 'Fournitures',
    'nav.animalHealth': 'Suivi de santé',
    'nav.animalShopping': 'Achats pour animaux',
    'nav.companions': 'Compagnons+',

    'nav.family': 'Ma famille',
    'nav.familyMembers': 'Membres de la famille',
    'nav.inviteMember': 'Inviter un membre',
    'nav.childProfiles': 'Profils des enfants',
    'nav.familyTasks': 'Tâches familiales',
    'nav.familyCalendar': 'Calendrier familial',
    'nav.familyPlanner': 'Planificateur familial',

    'nav.wellbeing': 'Mon bien-être',
    'nav.energy': 'Énergie',
    'nav.sleep': 'Sommeil',
    'nav.hydration': 'Hydratation',
    'nav.activity': 'Activité physique',
    'nav.rest': 'Repos',
    'nav.healthTracking': 'Suivi personnel',
    'nav.connectedDevices': 'Appareils connectés',

    'nav.vehicles': 'Mes véhicules',
    'nav.vehicleProfiles': 'Fiches des véhicules',
    'nav.vehicleMaintenance': 'Entretien',
    'nav.vehicleRepairs': 'Réparations',
    'nav.vehicleExpenses': 'Dépenses automobiles',
    'nav.vehicleHistory': 'Historique automobile',

    'nav.documents': 'Mes documents',
    'nav.digitalBooks': 'Livres numériques',
    'nav.sheets': 'Fiches',
    'nav.files': 'Fichiers',
    'nav.printableDocuments': 'Documents imprimables',

    /* TITRES DES ROUTES EXISTANTES */

    'landing': 'Accueil',
    'login': 'Connexion',
    'register': 'Inscription',
    'forgotPassword': 'Mot de passe oublié',
    'resetPassword': 'Réinitialisation du mot de passe',
    'dashboard': 'Tableau de bord',
    'today': 'Aujourd’hui',
    'calendar': 'Calendrier',
    'tasks': 'Tâches',
    'routines': 'Routines',
    'automations': 'Automatisations',
    'projects': 'Projets',
    'finances': 'Finances',
    'inventories': 'Inventaires',
    'notes': 'Notes',
    'pages': 'Pages',
    'books': 'Livres',
    'templates': 'Modèles',
    'marketplace': 'Marketplace',
    'publications': 'Publications',
    'print': 'Impression',
    'profile': 'Mon profil',
    'settings': 'Paramètres',

    /* TITRES DES FUTURES ROUTES */

    'planner': 'Planificateur intelligent',
    'habits': 'Habitudes',
    'resources': 'Ressources',
    'availability': 'Disponibilités',
    'constraints': 'Contraintes',
    'priorities': 'Priorités',
    'preferences': 'Préférences',
    'suggestions': 'Suggestions',
    'history': 'Historique',
    'postponedTasks': 'Tâches reportées',
    'income': 'Revenus',
    'expenses': 'Dépenses',
    'addExpense': 'Ajouter une dépense',
    'addIncome': 'Ajouter un revenu',
    'budgets': 'Budgets',
    'savings': 'Épargne',
    'debts': 'Dettes',
    'financialProjects': 'Projets financiers',
    'transactions': 'Transactions',
    'kitchen': 'Ma cuisine intelligente',
    'fridge': 'Mon frigo',
    'freezer': 'Mon congélateur',
    'pantry': 'Mon garde-manger',
    'groceries': 'Liste d’épicerie',
    'recipes': 'Recettes',
    'cookbook': 'Structura Food Life',
    'mealPlanner': 'Planificateur alimentaire',
    'nutrition': 'Nutrition',
    'house': 'Ma maison',
    'houseDesigner': 'Ma maison 2D/3D',
    'rooms': 'Pièces',
    'furniture': 'Mobilier',
    'houseInventory': 'Inventaire de la maison',
    'houseMaintenance': 'Entretien de la maison',
    'seasonalCleaning': 'Ménage saisonnier',
    'animals': 'Mes animaux',
    'animalProfiles': 'Fiches animales',
    'animalTasks': 'Tâches animalières',
    'animalFood': 'Nourriture',
    'animalSupplies': 'Fournitures',
    'animalHealth': 'Suivi de santé',
    'animalShopping': 'Achats pour animaux',
    'companions': 'Compagnons+',
    'family': 'Ma famille',
    'familyMembers': 'Membres de la famille',
    'inviteMember': 'Inviter un membre',
    'childProfiles': 'Profils des enfants',
    'familyTasks': 'Tâches familiales',
    'familyCalendar': 'Calendrier familial',
    'familyPlanner': 'Planificateur familial',
    'wellbeing': 'Mon bien-être',
    'energy': 'Énergie',
    'sleep': 'Sommeil',
    'hydration': 'Hydratation',
    'activity': 'Activité physique',
    'rest': 'Repos',
    'healthTracking': 'Suivi personnel',
    'connectedDevices': 'Appareils connectés',
    'vehicles': 'Mes véhicules',
    'vehicleProfiles': 'Fiches des véhicules',
    'vehicleMaintenance': 'Entretien',
    'vehicleRepairs': 'Réparations',
    'vehicleExpenses': 'Dépenses automobiles',
    'vehicleHistory': 'Historique automobile',
    'documents': 'Mes documents',
    'digitalBooks': 'Livres numériques',
    'sheets': 'Fiches',
    'files': 'Fichiers',
    'printableDocuments': 'Documents imprimables',

    /* PAGE D’ACCUEIL PUBLIQUE */

    'landing.title': 'Ta vie. Ta structure. Tes règles.',
    'landing.subtitle': 'Un seul espace pour organiser, automatiser et créer.',
    'landing.getStarted': 'Commencer gratuitement',
    'landing.discover': 'Découvrir Structura Life',
    'landing.features': 'Fonctionnalités',
    'landing.login': 'Se connecter',
    'landing.register': 'Créer un compte',
    'landing.ctaTitle': 'Construis un système d’organisation qui te ressemble.',
    'landing.ctaDescription': 'Personnalise ton espace de travail et simplifie ton quotidien.',
    'landing.footer': 'Tous droits réservés.',

    /* SECTION PRINCIPALE */

    'hero.badge': 'Ton espace de vie numérique',
    'hero.title': 'Ta vie. Ta structure. Tes règles.',
    'hero.description': 'Organise ton quotidien, automatise tes routines et crée tes propres outils dans un espace entièrement personnalisable.',
    'hero.start': 'Commencer gratuitement',
    'hero.discover': 'Découvrir Structura Life',
    'hero.note': 'Un espace personnel conçu pour évoluer avec toi.',

    /* APERÇU DE L’APPLICATION */

    'preview.label': 'Aperçu de ton espace',
    'preview.title': 'Mon tableau de bord',
    'preview.today': 'Aujourd’hui',
    'preview.morning': 'Routine du matin',
    'preview.tasks': 'Tâches quotidiennes',
    'preview.projects': 'Suivi des projets',
    'preview.calendar': 'Calendrier',
    'preview.goals': 'Objectifs',
    'preview.finances': 'Finances',
    'preview.notes': 'Notes',

    /* LES CINQ PILIERS */

    'pillars.label': 'Les fondations de Structura Life',
    'pillars.title': 'Cinq piliers. Un seul espace.',
    'pillars.description': 'Organise, automatise, crée, publie et imprime selon tes propres besoins.',

    'pillars.organize.title': 'Organiser',
    'pillars.organize.description': 'Centralise tes tâches, ton calendrier, tes projets et tes finances.',

    'pillars.automate.title': 'Automatiser',
    'pillars.automate.description': 'Configure tes routines une seule fois et retrouve automatiquement tes tâches quotidiennes.',

    'pillars.create.title': 'Créer',
    'pillars.create.description': 'Conçois tes propres pages, modèles, agendas et livres numériques.',

    'pillars.publish.title': 'Publier',
    'pillars.publish.description': 'Prépare tes créations pour les partager ou les publier.',

    'pillars.print.title': 'Imprimer',
    'pillars.print.description': 'Transforme tes créations numériques en documents prêts à imprimer.',

    /* FONCTIONNALITÉS PUBLIQUES */

    'features.label': 'Fonctionnalités',
    'features.title': 'Tout ce dont tu as besoin, au même endroit.',

    'features.tasks.title': 'Gestion des tâches',
    'features.tasks.description': 'Organise tes tâches, définis tes priorités et suis ta progression.',

    'features.routines.title': 'Routines intelligentes',
    'features.routines.description': 'Configure tes routines et automatise tes tâches récurrentes.',

    'features.calendar.title': 'Calendrier personnalisé',
    'features.calendar.description': 'Planifie tes journées, tes événements et tes échéances.',

    'features.finances.title': 'Gestion financière',
    'features.finances.description': 'Suis tes revenus, tes dépenses, tes budgets et ton épargne.',

    'features.projects.title': 'Gestion des projets',
    'features.projects.description': 'Transforme tes idées en projets structurés et suis leur progression.',

    'features.inventory.title': 'Inventaires personnalisés',
    'features.inventory.description': 'Garde une trace de tes biens, de tes ressources et de tes stocks.',

    'features.editor.title': 'Éditeur de pages',
    'features.editor.description': 'Crée tes propres pages à l’aide de blocs personnalisables.',

    'features.books.title': 'Livres et agendas',
    'features.books.description': 'Conçois tes livres numériques, tes agendas et tes documents imprimables.',

    /* À PROPOS */

    'about.label': 'Notre vision',
    'about.title': 'Un système d’organisation qui te ressemble.',
    'about.description': 'Structura Life est conçu pour t’aider à construire ton propre système d’organisation sans devoir adapter ta vie à une structure prédéfinie.',

    /* APPEL À L’ACTION */

    'cta.title': 'Construis ton propre espace.',
    'cta.description': 'Commence à organiser ta vie selon tes besoins, tes objectifs et tes règles.',
    'cta.start': 'Créer mon compte gratuit',

    /* PIED DE PAGE */

    'footer.slogan': 'Ta vie. Ta structure. Tes règles.',
    'footer.development': 'Structura Life est actuellement en développement.',
    'footer.rights': 'Tous droits réservés.',

    /* AUTHENTIFICATION */

    'auth.login': 'Se connecter',
    'auth.register': 'Créer un compte',
    'auth.logout': 'Se déconnecter',
    'auth.email': 'Adresse courriel',
    'auth.password': 'Mot de passe',
    'auth.confirmPassword': 'Confirmer le mot de passe',
    'auth.currentPassword': 'Mot de passe actuel',
    'auth.newPassword': 'Nouveau mot de passe',
    'auth.firstName': 'Prénom',
    'auth.lastName': 'Nom de famille',
    'auth.username': 'Nom d’utilisateur',
    'auth.rememberMe': 'Se souvenir de moi',
    'auth.forgotPassword': 'Mot de passe oublié?',
    'auth.resetPassword': 'Réinitialiser le mot de passe',
    'auth.sendResetLink': 'Envoyer le lien de récupération',
    'auth.resendConfirmation': 'Renvoyer le courriel de confirmation',
    'auth.alreadyHaveAccount': 'Tu as déjà un compte?',
    'auth.noAccount': 'Tu n’as pas encore de compte?',
    'auth.welcomeBack': 'Bon retour!',
    'auth.createAccount': 'Créer ton espace personnel',
    'auth.checkEmail': 'Vérifie ta boîte de réception.',
    'auth.confirmEmail': 'Confirme ton adresse courriel.',
    'auth.passwordUpdated': 'Ton mot de passe a été mis à jour.',
    'auth.passwordRequirement': 'Minimum de 12 caractères.',
    'auth.showPassword': 'Afficher le mot de passe',
    'auth.hidePassword': 'Masquer le mot de passe',
    'auth.resetSent': 'Si un compte correspond à cette adresse courriel, un lien de récupération pourra être envoyé.',
    'auth.registrationSuccess': 'Inscription reçue. Vérifie ta boîte de réception.',

    /* ERREURS D’AUTHENTIFICATION */

    'errors.INVALID_EMAIL': 'Adresse courriel invalide.',
    'errors.PASSWORD_TOO_SHORT': 'Ton mot de passe doit contenir au moins 12 caractères.',
    'errors.PASSWORD_REQUIRED': 'Un mot de passe est obligatoire.',
    'errors.PASSWORD_MISMATCH': 'Les mots de passe ne correspondent pas.',
    'errors.AUTHENTICATION_REQUIRED': 'Tu dois être connecté pour accéder à cette page.',
    'errors.invalidCredentials': 'Adresse courriel ou mot de passe incorrect.',
    'errors.emailNotConfirmed': 'Ton adresse courriel n’a pas été confirmée.',
    'errors.network': 'Impossible de joindre le serveur.',
    'errors.rateLimit': 'Trop de tentatives. Réessaie plus tard.',
    'errors.unknown': 'Une erreur inattendue est survenue.',

    /* TABLEAU DE BORD */

    'dashboard.title': 'Tableau de bord',
    'dashboard.welcome': 'Bienvenue, {name}!',
    'dashboard.overview': 'Vue d’ensemble',
    'dashboard.quickActions': 'Actions rapides',
    'dashboard.todayTasks': 'Tâches du jour',
    'dashboard.upcomingEvents': 'Événements à venir',
    'dashboard.activeProjects': 'Projets actifs',
    'dashboard.dailyProgress': 'Progression quotidienne',
    'dashboard.recentActivity': 'Activité récente',
    'dashboard.personalWorkspace': 'Mon espace personnel',
    'dashboard.workspaceDescription': 'Ton espace personnel d’organisation.',
    'dashboard.noActivity': 'Aucune activité récente pour le moment.',

    /* ESPACES DE TRAVAIL */

    'workspace.personal': 'Personnel',
    'workspace.family': 'Familial',
    'workspace.professional': 'Professionnel',
    'workspace.shared': 'Partagé',
    'workspace.owner': 'Propriétaire',
    'workspace.admin': 'Administrateur',
    'workspace.editor': 'Éditeur',
    'workspace.viewer': 'Lecteur',

    /* TÂCHES */

    'tasks.title': 'Mes tâches',
    'tasks.new': 'Nouvelle tâche',
    'tasks.name': 'Nom de la tâche',
    'tasks.description': 'Description',
    'tasks.dueDate': 'Date d’échéance',
    'tasks.priority': 'Priorité',
    'tasks.status': 'Statut',
    'tasks.completed': 'Terminée',
    'tasks.pending': 'À faire',
    'tasks.inProgress': 'En cours',
    'tasks.overdue': 'En retard',
    'tasks.recurring': 'Récurrente',
    'tasks.markComplete': 'Marquer comme terminée',
    'tasks.markIncomplete': 'Marquer comme non terminée',
    'tasks.noTasks': 'Aucune tâche pour le moment.',

    'tasks.scheduled': 'Planifiée',
    'tasks.cancelled': 'Annulée',
    'tasks.postponed': 'Reportée',
    'tasks.missed': 'Manquée',
    'tasks.subtasks': 'Sous-tâches',
    'tasks.checklist': 'Liste de vérification',
    'tasks.instructions': 'Instructions',
    'tasks.notes': 'Notes',
    'tasks.estimatedDuration': 'Durée estimée',
    'tasks.actualDuration': 'Durée réelle',
    'tasks.activeDuration': 'Durée active',
    'tasks.passiveDuration': 'Durée passive',
    'tasks.physicalEffort': 'Effort physique',
    'tasks.mentalEffort': 'Effort mental',
    'tasks.dependencies': 'Dépendances',
    'tasks.resources': 'Ressources nécessaires',
    'tasks.manual': 'Planification manuelle',
    'tasks.automatic': 'Planification automatique',
    'tasks.adaptive': 'Planification adaptative',

    /* PRIORITÉS */

    'priority.none': 'Aucune',
    'priority.low': 'Faible',
    'priority.medium': 'Moyenne',
    'priority.normal': 'Normale',
    'priority.high': 'Élevée',
    'priority.urgent': 'Urgente',
    'priority.essential': 'Essentielle',

    /* CALENDRIER */

    'calendar.title': 'Mon calendrier',
    'calendar.day': 'Jour',
    'calendar.week': 'Semaine',
    'calendar.month': 'Mois',
    'calendar.year': 'Année',
    'calendar.agenda': 'Agenda',
    'calendar.today': 'Aujourd’hui',
    'calendar.newEvent': 'Nouvel événement',
    'calendar.allDay': 'Toute la journée',
    'calendar.startDate': 'Date de début',
    'calendar.endDate': 'Date de fin',
    'calendar.startTime': 'Heure de début',
    'calendar.endTime': 'Heure de fin',
    'calendar.calendars': 'Mes calendriers',
    'calendar.newCalendar': 'Nouveau calendrier',
    'calendar.categories': 'Catégories',
    'calendar.newCategory': 'Nouvelle catégorie',
    'calendar.noEvents': 'Aucun événement',
    'calendar.previous': 'Période précédente',
    'calendar.next': 'Période suivante',
    'calendar.color': 'Couleur',

    /* ROUTINES */

    'routines.title': 'Mes routines',
    'routines.new': 'Nouvelle routine',
    'routines.morning': 'Routine du matin',
    'routines.evening': 'Routine du soir',
    'routines.active': 'Routine active',
    'routines.paused': 'Routine en pause',

    /* AUTOMATISATIONS */

    'automations.title': 'Mes automatisations',
    'automations.new': 'Nouvelle automatisation',
    'automations.enabled': 'Activée',
    'automations.disabled': 'Désactivée',
    'automations.trigger': 'Déclencheur',
    'automations.action': 'Action',
    'automations.conditions': 'Conditions',
    'automations.exceptions': 'Exceptions',

    /* RÉCURRENCES */

    'recurrence.none': 'Ne jamais répéter',
    'recurrence.daily': 'Tous les jours',
    'recurrence.weekly': 'Toutes les semaines',
    'recurrence.monthly': 'Tous les mois',
    'recurrence.yearly': 'Tous les ans',
    'recurrence.weekdays': 'Jours de semaine',
    'recurrence.weekends': 'Fins de semaine',
    'recurrence.custom': 'Personnalisée',
    'recurrence.interval': 'Intervalle',
    'recurrence.start': 'Début de la récurrence',
    'recurrence.end': 'Fin de la récurrence',
    'recurrence.neverEnds': 'Sans date de fin',
    'recurrence.skipOccurrence': 'Ignorer cette occurrence',
    'recurrence.editOccurrence': 'Modifier cette occurrence',
    'recurrence.editSeries': 'Modifier toute la série',
    'recurrence.editFuture': 'Modifier cette occurrence et les suivantes',
    'recurrence.biweekly': 'Toutes les deux semaines',
    'recurrence.quarterly': 'Tous les trois mois',
    'recurrence.semiannual': 'Tous les six mois',
    'recurrence.seasonal': 'Saisonnière',
    'recurrence.multiYear': 'Pluriannuelle',
    'recurrence.timeSlots': 'Plages horaires',
    'recurrence.flexibleWindow': 'Période flexible',

    /* PROJETS */

    'projects.title': 'Mes projets',
    'projects.new': 'Nouveau projet',
    'projects.progress': 'Progression',
    'projects.active': 'Actif',
    'projects.completed': 'Terminé',
    'projects.paused': 'En pause',
    'projects.archived': 'Archivé',
    'projects.subprojects': 'Sous-projets',
    'projects.newSubproject': 'Nouveau sous-projet',
    'projects.objectives': 'Objectifs',
    'projects.deadline': 'Échéance',
    'projects.budget': 'Budget du projet',
    'projects.dependencies': 'Dépendances',
    'projects.milestones': 'Étapes importantes',

    /* FINANCES */

    'finances.title': 'Mes finances',
    'finances.income': 'Revenus',
    'finances.expenses': 'Dépenses',
    'finances.balance': 'Solde',
    'finances.budget': 'Budget',
    'finances.savings': 'Épargne',
    'finances.debts': 'Dettes',
    'finances.transactions': 'Transactions',
    'finances.newIncome': 'Nouveau revenu',
    'finances.newExpense': 'Nouvelle dépense',
    'finances.amount': 'Montant',
    'finances.category': 'Catégorie',
    'finances.currency': 'Devise',
    'finances.projects': 'Projets financiers',
    'finances.savingsGoal': 'Objectif d’épargne',
    'finances.recurringExpense': 'Dépense récurrente',
    'finances.recurringIncome': 'Revenu récurrent',

    /* INVENTAIRES */

    'inventories.title': 'Mes inventaires',
    'inventories.new': 'Nouvel inventaire',
    'inventories.newItem': 'Nouvel article',
    'inventories.quantity': 'Quantité',
    'inventories.location': 'Emplacement',
    'inventories.stock': 'Stock disponible',
    'inventories.lowStock': 'Stock faible',
    'inventories.unit': 'Unité',
    'inventories.minimumStock': 'Stock minimum',
    'inventories.expirationDate': 'Date de péremption',

    /* CUISINE INTELLIGENTE */

    'kitchen.title': 'Ma cuisine intelligente',
    'kitchen.fridge': 'Mon frigo',
    'kitchen.freezer': 'Mon congélateur',
    'kitchen.pantry': 'Mon garde-manger',
    'kitchen.addAppliance': 'Ajouter un appareil',
    'kitchen.addFood': 'Ajouter un aliment',
    'kitchen.foodInventory': 'Inventaire alimentaire',
    'kitchen.capacity': 'Capacité',
    'kitchen.temperature': 'Température',
    'kitchen.shelves': 'Tablettes',
    'kitchen.drawers': 'Tiroirs',
    'kitchen.compartments': 'Compartiments',
    'kitchen.purchaseDate': 'Date d’achat',
    'kitchen.openingDate': 'Date d’ouverture',
    'kitchen.freezingDate': 'Date de congélation',
    'kitchen.expirationDate': 'Date de péremption',
    'kitchen.remainingFood': 'Qu’est-ce qu’il te reste dans ta cuisine?',
    'kitchen.suggestedLocation': 'Emplacement suggéré',
    'kitchen.confirmLocation': 'Confirmer l’emplacement',

    /* ÉPICERIE */

    'groceries.title': 'Ma liste d’épicerie',
    'groceries.newList': 'Nouvelle liste',
    'groceries.addItem': 'Ajouter un article',
    'groceries.missingIngredients': 'Ingrédients manquants',
    'groceries.purchased': 'Acheté',
    'groceries.estimatedCost': 'Coût estimé',
    'groceries.actualCost': 'Coût réel',
    'groceries.shoppingDay': 'Jour d’épicerie',
    'groceries.updateInventory': 'Mettre à jour les inventaires',

    /* RECETTES */

    'recipes.title': 'Mes recettes',
    'recipes.new': 'Nouvelle recette',
    'recipes.ingredients': 'Ingrédients',
    'recipes.instructions': 'Préparation',
    'recipes.servings': 'Portions',
    'recipes.preparationTime': 'Temps de préparation',
    'recipes.cookingTime': 'Temps de cuisson',
    'recipes.totalTime': 'Temps total',
    'recipes.equipment': 'Équipement nécessaire',
    'recipes.nutrition': 'Valeurs nutritives',
    'recipes.allergens': 'Allergènes',
    'recipes.substitutions': 'Substitutions',
    'recipes.storage': 'Conservation',
    'recipes.cost': 'Coût estimé',
    'recipes.favorites': 'Recettes favorites',
    'recipes.import': 'Importer une recette',
    'recipes.availableIngredients': 'Ingrédients disponibles',
    'recipes.missingIngredients': 'Ingrédients manquants',

    /* LIVRE DE RECETTES */

    'cookbook.title': 'Structura Food Life',
    'cookbook.description': 'Mon livre de recettes personnalisé.',
    'cookbook.newRecipe': 'Ajouter une recette',
    'cookbook.tested': 'Recette testée',
    'cookbook.experimental': 'Recette expérimentale',
    'cookbook.publish': 'Publier la recette',

    /* PLANIFICATEUR ALIMENTAIRE */

    'mealPlanner.title': 'Planificateur alimentaire',
    'mealPlanner.breakfast': 'Déjeuner',
    'mealPlanner.lunch': 'Dîner',
    'mealPlanner.dinner': 'Souper',
    'mealPlanner.snack': 'Collation',
    'mealPlanner.dessert': 'Dessert',
    'mealPlanner.manual': 'Planification manuelle',
    'mealPlanner.semiAutomatic': 'Planification semi-automatique',
    'mealPlanner.automatic': 'Planification automatique',
    'mealPlanner.generate': 'Générer un menu',
    'mealPlanner.regenerate': 'Régénérer le menu',
    'mealPlanner.lockMeal': 'Verrouiller le repas',
    'mealPlanner.leftovers': 'Restes',
    'mealPlanner.budget': 'Budget alimentaire',
    'mealPlanner.antiWaste': 'Anti-gaspillage',
    'mealPlanner.economical': 'Économique',
    'mealPlanner.quick': 'Repas rapides',
    'mealPlanner.lowEnergy': 'Faible effort',
    'mealPlanner.confirmConsumed': 'Confirmer le repas consommé',

    /* NUTRITION */

    'nutrition.title': 'Nutrition',
    'nutrition.calories': 'Calories',
    'nutrition.protein': 'Protéines',
    'nutrition.carbohydrates': 'Glucides',
    'nutrition.fat': 'Lipides',
    'nutrition.fibre': 'Fibres',
    'nutrition.vitamins': 'Vitamines',
    'nutrition.minerals': 'Minéraux',
    'nutrition.water': 'Eau',
    'nutrition.goals': 'Objectifs nutritionnels',

    /* MAISON */

    'house.title': 'Ma maison',
    'house.new': 'Ajouter une maison',
    'house.rooms': 'Pièces',
    'house.floors': 'Étages',
    'house.furniture': 'Mobilier',
    'house.inventory': 'Inventaire',
    'house.maintenance': 'Entretien',
    'house.addRoom': 'Ajouter une pièce',
    'house.addFurniture': 'Ajouter un meuble',
    'house.dimensions': 'Dimensions',
    'house.width': 'Largeur',
    'house.length': 'Longueur',
    'house.height': 'Hauteur',

    /* CONCEPTION 2D ET 3D */

    'houseDesigner.title': 'Ma maison 2D/3D',
    'houseDesigner.view2D': 'Vue 2D',
    'houseDesigner.view3D': 'Vue 3D',
    'houseDesigner.rotate': 'Pivoter',
    'houseDesigner.move': 'Déplacer',
    'houseDesigner.resize': 'Redimensionner',
    'houseDesigner.grid': 'Grille',
    'houseDesigner.savePlan': 'Enregistrer le plan',

    /* MÉNAGE SAISONNIER */

    'seasonalCleaning.title': 'Ménage saisonnier',
    'seasonalCleaning.spring': 'Printemps',
    'seasonalCleaning.summer': 'Été',
    'seasonalCleaning.autumn': 'Automne',
    'seasonalCleaning.winter': 'Hiver',
    'seasonalCleaning.keep': 'Conserver',
    'seasonalCleaning.donate': 'Donner',
    'seasonalCleaning.sell': 'Vendre',
    'seasonalCleaning.recycle': 'Recycler',
    'seasonalCleaning.discard': 'Jeter',
    'seasonalCleaning.repair': 'Réparer',
    'seasonalCleaning.decideLater': 'Décider plus tard',

    /* ANIMAUX */

    'animals.title': 'Mes animaux',
    'animals.new': 'Ajouter un animal',
    'animals.name': 'Nom',
    'animals.species': 'Espèce',
    'animals.breed': 'Race',
    'animals.birthDate': 'Date de naissance',
    'animals.weight': 'Poids',
    'animals.sex': 'Sexe',
    'animals.food': 'Alimentation',
    'animals.feeding': 'Repas',
    'animals.supplies': 'Fournitures',
    'animals.litter': 'Litière',
    'animals.grooming': 'Toilettage',
    'animals.health': 'Santé',
    'animals.appointments': 'Rendez-vous',
    'animals.vaccines': 'Vaccins',
    'animals.medications': 'Médicaments',
    'animals.tasks': 'Tâches animalières',
    'animals.linkCompanions': 'Associer à Compagnons+',

    /* FAMILLE */

    'family.title': 'Ma famille',
    'family.members': 'Membres de la famille',
    'family.addMember': 'Ajouter un membre',
    'family.invite': 'Inviter un membre',
    'family.childProfile': 'Profil enfant',
    'family.createChildProfile': 'Créer un profil enfant',
    'family.linkAccount': 'Associer un compte existant',
    'family.assignTask': 'Attribuer une tâche',
    'family.sharedCalendar': 'Calendrier partagé',
    'family.weeklyTasks': 'Tâches de la semaine',
    'family.printTasks': 'Imprimer les tâches',
    'family.permissions': 'Autorisations',
    'family.pendingInvitation': 'Invitation en attente',

    /* BIEN-ÊTRE */

    'wellbeing.title': 'Mon bien-être',
    'wellbeing.checkIn': 'Bilan personnel',
    'wellbeing.energy': 'Niveau d’énergie',
    'wellbeing.sleep': 'Sommeil',
    'wellbeing.mood': 'Humeur',
    'wellbeing.stress': 'Stress',
    'wellbeing.pain': 'Douleur',
    'wellbeing.physicalFatigue': 'Fatigue physique',
    'wellbeing.mentalFatigue': 'Fatigue mentale',
    'wellbeing.hydration': 'Hydratation',
    'wellbeing.activity': 'Activité physique',
    'wellbeing.rest': 'Repos',
    'wellbeing.breaks': 'Pauses',
    'wellbeing.limitations': 'Limitations personnelles',
    'wellbeing.restMode': 'Mode repos',
    'wellbeing.connectedDevices': 'Appareils connectés',
    'wellbeing.manualEntry': 'Saisie manuelle',
    'wellbeing.privateData': 'Données personnelles privées',

    /* VÉHICULES */

    'vehicles.title': 'Mes véhicules',
    'vehicles.new': 'Ajouter un véhicule',
    'vehicles.make': 'Marque',
    'vehicles.model': 'Modèle',
    'vehicles.year': 'Année',
    'vehicles.mileage': 'Kilométrage',
    'vehicles.registration': 'Immatriculation',
    'vehicles.insurance': 'Assurance',
    'vehicles.maintenance': 'Entretien',
    'vehicles.repairs': 'Réparations',
    'vehicles.expenses': 'Dépenses',
    'vehicles.fuel': 'Carburant',
    'vehicles.parts': 'Pièces',
    'vehicles.serviceHistory': 'Historique d’entretien',
    'vehicles.nextService': 'Prochain entretien',

    /* DOCUMENTS */

    'documents.title': 'Mes documents',
    'documents.new': 'Nouveau document',
    'documents.upload': 'Importer un document',
    'documents.digitalBooks': 'Livres numériques',
    'documents.sheets': 'Fiches',
    'documents.files': 'Fichiers',
    'documents.printable': 'Documents imprimables',
    'documents.folders': 'Dossiers',
    'documents.newFolder': 'Nouveau dossier',

    /* CRÉATION */

    'notes.title': 'Mes notes',
    'notes.new': 'Nouvelle note',

    'pages.title': 'Mes pages',
    'pages.new': 'Nouvelle page',
    'pages.addBlock': 'Ajouter un bloc',
    'pages.empty': 'Commence à créer ta page.',

    'books.title': 'Mes livres',
    'books.new': 'Nouveau livre',
    'books.cover': 'Couverture',
    'books.chapter': 'Chapitre',
    'books.addPage': 'Ajouter une page',
    'books.addChapter': 'Ajouter un chapitre',

    'templates.title': 'Mes modèles',
    'templates.new': 'Nouveau modèle',
    'templates.use': 'Utiliser ce modèle',

    /* BLOCS DE L’ÉDITEUR */

    'blocks.text': 'Texte',
    'blocks.heading': 'Titre',
    'blocks.image': 'Image',
    'blocks.table': 'Tableau',
    'blocks.checklist': 'Liste de vérification',
    'blocks.bulletList': 'Liste à puces',
    'blocks.numberedList': 'Liste numérotée',
    'blocks.quote': 'Citation',
    'blocks.divider': 'Séparateur',
    'blocks.calendar': 'Calendrier',
    'blocks.tasks': 'Liste de tâches',
    'blocks.chart': 'Graphique',
    'blocks.spacer': 'Espacement',

    /* MARKETPLACE */

    'marketplace.title': 'Marketplace',
    'marketplace.browse': 'Explorer les créations',
    'marketplace.free': 'Gratuit',
    'marketplace.paid': 'Payant',
    'marketplace.creator': 'Créateur',
    'marketplace.price': 'Prix',
    'marketplace.publish': 'Publier une création',

    /* PUBLICATIONS */

    'publications.title': 'Mes publications',
    'publications.draft': 'Brouillon',
    'publications.published': 'Publiée',
    'publications.unpublished': 'Non publiée',

    /* IMPRESSION */

    'print.title': 'Centre d’impression',
    'print.preview': 'Aperçu avant impression',
    'print.paperSize': 'Format du papier',
    'print.orientation': 'Orientation',
    'print.portrait': 'Portrait',
    'print.landscape': 'Paysage',
    'print.margins': 'Marges',
    'print.exportPDF': 'Exporter en PDF',
    'print.print': 'Imprimer',

    /* COMPAGNON INTELLIGENT */

    'assistant.title': 'Mon compagnon intelligent',
    'assistant.open': 'Ouvrir le compagnon',
    'assistant.close': 'Fermer le compagnon',
    'assistant.placeholder': 'Comment puis-je t’aider?',
    'assistant.send': 'Envoyer',
    'assistant.suggestions': 'Suggestions',
    'assistant.planDay': 'Planifier ma journée',
    'assistant.organizeTasks': 'Organiser mes tâches',
    'assistant.adjustSchedule': 'Adapter mon horaire',
    'assistant.reviewPlan': 'Vérifier le plan proposé',
    'assistant.confirmAction': 'Confirmer cette action',
    'assistant.comingSoon': 'Ton compagnon intelligent sera bientôt disponible.',

    /* PROFIL */

    'profile.title': 'Mon profil',
    'profile.firstName': 'Prénom',
    'profile.lastName': 'Nom de famille',
    'profile.username': 'Nom d’utilisateur',
    'profile.bio': 'Biographie',
    'profile.avatar': 'Photo de profil',
    'profile.edit': 'Modifier mon profil',

    /* PARAMÈTRES */

    'settings.title': 'Paramètres',
    'settings.general': 'Général',
    'settings.appearance': 'Apparence',
    'settings.language': 'Langue',
    'settings.theme': 'Thème',
    'settings.timezone': 'Fuseau horaire',
    'settings.dateFormat': 'Format de date',
    'settings.timeFormat': 'Format de l’heure',
    'settings.currency': 'Devise',
    'settings.weekStartsOn': 'Premier jour de la semaine',
    'settings.notifications': 'Notifications',
    'settings.emailNotifications': 'Notifications par courriel',
    'settings.appNotifications': 'Notifications dans l’application',
    'settings.security': 'Sécurité',
    'settings.privacy': 'Confidentialité',
    'settings.account': 'Compte',
    'settings.changePassword': 'Changer le mot de passe',
    'settings.deleteAccount': 'Supprimer mon compte',

    /* THÈMES */

    'theme.light': 'Clair',
    'theme.dark': 'Sombre',
    'theme.system': 'Automatique',

    /* LANGUES */

    'language.fr': 'Français',
    'language.en': 'English',

    /* JOURS DE LA SEMAINE */

    'days.sunday': 'Dimanche',
    'days.monday': 'Lundi',
    'days.tuesday': 'Mardi',
    'days.wednesday': 'Mercredi',
    'days.thursday': 'Jeudi',
    'days.friday': 'Vendredi',
    'days.saturday': 'Samedi',

    /* MOIS DE L’ANNÉE */

    'months.january': 'Janvier',
    'months.february': 'Février',
    'months.march': 'Mars',
    'months.april': 'Avril',
    'months.may': 'Mai',
    'months.june': 'Juin',
    'months.july': 'Juillet',
    'months.august': 'Août',
    'months.september': 'Septembre',
    'months.october': 'Octobre',
    'months.november': 'Novembre',
    'months.december': 'Décembre'

});

export default fr;
