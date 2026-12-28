-- Power BI questions checked against learn.microsoft.com: eleven wrong answers
-- (84, 132, 137, 199, 203, 209, 216, 221, 228, 229, 233), four English texts that
-- belonged to another question (85, 86, 90, 107) and eight texts made accurate
-- (28, 55, 63, 138, 153, 190, 212, 223).

-- Question 28
update public.quiz_questions set
  question = 'Vous devez créer un dataset Power BI. Une table de ventes très volumineuse, dans Azure SQL, doit être interrogée en quasi temps réel. De petites tables de référence, actualisées une fois par jour, doivent être importées pour accélérer les visuels. Quel mode de dataset utiliser ?',
  question_en = 'You need to create a Power BI dataset. A very large sales table in Azure SQL must be queried in near real time. Small reference tables, refreshed once a day, must be imported to speed up the visuals. Which dataset mode should you use?',
  explanation = 'Un modèle composite combine plusieurs modes de stockage : la table de ventes reste en DirectQuery, donc à jour, et les petites tables sont importées, donc rapides. Import seul ne donnerait pas le quasi temps réel, DirectQuery seul n''importerait rien, et une connexion en direct utilise un modèle qui existe déjà.',
  explanation_en = 'A composite model combines several storage modes: the sales table stays in DirectQuery, so it is current, and the small tables are imported, so they are fast. Import alone would not give near real time, DirectQuery alone would not import anything, and a live connection uses a model that already exists.'
where id = '0a31008e-66f6-44c0-a7e8-b70c06796066';

-- Question 55
update public.quiz_questions set
  explanation = '« Utiliser le thème de destination » applique le thème du tableau de bord aux visuels épinglés, et le thème sombre donne le même rendu à toutes les tuiles. Les rapports gardent leurs couleurs d''origine : le thème du tableau de bord ne modifie que les tuiles, jamais les visuels du rapport.',
  explanation_en = '"Use destination theme" applies the dashboard''s theme to the pinned visuals, and the dark theme gives every tile the same look. The reports keep their original colors: the dashboard theme only changes the tiles, never the visuals in the report.'
where id = 'a0ef3dba-0c39-46fe-bece-625524785587';

-- Question 63
update public.quiz_questions set
  explanation = 'USERPRINCIPALNAME() renvoie l''UPN de l''utilisateur (au format utilisateur@domaine.com) dans Power BI Desktop comme dans le service : on le compare à la colonne Email Address. USERNAME() renvoie aussi l''UPN dans le service, mais DOMAINE\utilisateur dans Desktop : le filtre ne fonctionnerait donc pas dans les deux.',
  explanation_en = 'USERPRINCIPALNAME() returns the user''s UPN (in the user@domain.com format) in both Power BI Desktop and the service: you compare it to the Email Address column. USERNAME() also returns the UPN in the service, but DOMAIN\user in Desktop, so the filter would not work in both.'
where id = '748223bc-3473-4dd4-b03d-8b5a7045c9eb';

-- Question 84
update public.quiz_questions set
  correct_indexes = '{0}',
  explanation = 'L''éditeur Power Query n''affiche qu''un aperçu : les données sont chargées après toutes les étapes. Avec SQL Server, l''étape de filtre est traduite en clause WHERE (query folding) : seules les lignes filtrées sont lues et importées. L''objectif est donc atteint.',
  explanation_en = 'Power Query Editor only shows a preview: data is loaded after all the steps. With SQL Server, the filter step is translated into a WHERE clause (query folding): only the filtered rows are read and imported. The goal is therefore met.'
where id = '8b3656ac-560d-4b2f-af6b-ae5673b5f181';

-- Question 85
update public.quiz_questions set
  question_en = 'You model data with Power BI. A large SQL Server table "Order" exceeds 100 million records; during development you must import a sample. Solution: you write a DAX expression using the FILTER function. Does this meet the goal?',
  explanation_en = 'DAX runs after import: the whole table is already loaded. FILTER doesn''t reduce the imported volume. Sampling must happen at the source or in Power Query.'
where id = '3f3d695e-2855-4329-a81a-1dfaa955bb35';

-- Question 86
update public.quiz_questions set
  question_en = 'You model data with Power BI. A large SQL Server table "Order" exceeds 100 million records; during development you must import a sample. Solution: you add a WHERE clause to the SQL statement. Does this meet the goal?',
  explanation_en = 'A WHERE clause filters at the source: only the sample is transferred and imported. This is the correct way to limit volume at import time.'
where id = '782fe64d-bb2c-4df5-8dab-75022818d769';

-- Question 90
update public.quiz_questions set
  question_en = 'A report imports a date table and a sales table with three date keys: Due Date, Order Date, Delivery Date. You must analyze sales by each. Solution: in Power Query, you rename the date query to "Due Date" then reference it twice to create Order Date and Delivery Date. Does this meet the goal?',
  explanation_en = 'Creating three separate date tables (role-playing dimensions) via referenced queries gives each key its own active relationship, enabling analysis by Due/Order/Delivery Date.'
where id = '00aecfc1-859e-4111-852c-18847d5c71cd';

-- Question 107
update public.quiz_questions set
  question_en = 'A bar chart has Salary as value and Employee as axis. You must add a reference line showing employees above the median salary. Solution: you create an average line using the Salary measure. Does this meet the goal?',
  explanation_en = 'The median is not the average: an average line won''t correctly show employees above the median. You need a 50% percentile line.'
where id = '0608f350-94a7-4ebb-9cbd-984a7b6dc43e';

-- Question 132
update public.quiz_questions set
  question = 'Un modèle contient une table Country où un manager représente un seul pays. Le rapport est consulté dans le service Power BI. Vous devez appliquer la RLS pour que chaque manager ne voie que son pays, en minimisant le nombre de rôles. Quelles deux actions (chacune est une solution complète) ?',
  question_en = 'A model has a Country table where a manager represents a single country. The report is viewed in the Power BI service. You must apply RLS so each manager sees only their country, minimizing the number of roles. Which two actions (each a complete solution)?',
  options = '["Créer un rôle unique qui filtre Country[Manager_Email] avec la fonction USERNAME().", "Créer un rôle unique qui filtre Country[Manager_Email] avec USERPRINCIPALNAME().", "Pour la relation Purchase Detail / Purchase, activer le filtre de sécurité bidirectionnel.", "Créer un rôle par pays.", "Passer la relation Purchase / Purchase Detail en direction de filtre croisé Simple."]'::jsonb,
  options_en = '["Create a single role filtering Country[Manager_Email] using USERNAME().", "Create a single role filtering Country[Manager_Email] using USERPRINCIPALNAME().", "For the Purchase Detail / Purchase relationship, enable bidirectional security filter.", "Create one role per country.", "Set the Purchase / Purchase Detail cross-filter direction to Single."]'::jsonb,
  explanation = 'Dans le service Power BI, USERNAME() et USERPRINCIPALNAME() renvoient tous les deux l''UPN de l''utilisateur connecté, que l''on compare à Manager_Email : un seul rôle couvre tous les pays. Un rôle par pays multiplierait inutilement les rôles.',
  explanation_en = 'In the Power BI service, USERNAME() and USERPRINCIPALNAME() both return the signed-in user''s UPN, which you compare to Manager_Email: one role covers every country. One role per country would needlessly multiply roles.'
where id = 'effb16c1-9f19-4c3f-93e1-66b16e0f0292';

-- Question 137
update public.quiz_questions set
  question = 'La table Product Inventory contient 25 millions de lignes, reliée à Date par DateKey et à Product par ProductKey. Elle contient aussi UnitCost et MovementDate, qui répète la date déjà donnée par DateKey. Vous devez réduire la taille du modèle sans perdre d''information. Que faites-vous ?',
  question_en = 'The Product Inventory table has 25 million rows, related to Date via DateKey and to Product via ProductKey. It also contains UnitCost and MovementDate, which repeats the date already given by DateKey. You must reduce model size without losing information. What should you do?',
  correct_indexes = '{3}',
  explanation = 'MovementDate répète une date déjà disponible par la relation avec la table Date : la supprimer allège les 25 millions de lignes sans perte d''information. « Ne pas synthétiser » change seulement l''affichage par défaut, pas la taille. Passer UnitCost en entier ferait perdre les décimales, et supprimer la relation empêcherait l''analyse par date.',
  explanation_en = 'MovementDate repeats a date already available through the relationship with the Date table: removing it lightens the 25 million rows with no loss of information. "Don''t Summarize" only changes the default display, not the size. Turning UnitCost into an integer would lose the decimals, and removing the relationship would prevent analysis by date.'
where id = '7ca3961b-df76-42a3-a69e-dda8966b0869';

-- Question 138
update public.quiz_questions set
  question = 'Un rapport de ventes, réservé au territoire NorthWest, lit une vue SQL Server qui contient tous les territoires. Il doit fournir : nombre de commandes et somme des ventes par date de commande, nombre de clients ayant commandé, quantité moyenne par commande. Vous devez réduire les temps d''actualisation et de requête. Quelles deux actions ?',
  question_en = 'A sales report, for the NorthWest territory only, reads a SQL Server view that contains every territory. It must provide: count of orders and sum of sales by order date, number of customers who ordered, average quantity per order. You must reduce refresh and query times. Which two actions?'
where id = '46e362ce-50cc-481d-80fb-c30bf7bbb256';

-- Question 153
update public.quiz_questions set
  explanation = '« Utiliser le thème de destination » applique le thème du tableau de bord aux visuels épinglés, et le thème sombre donne le même rendu à toutes les tuiles. Les rapports gardent leurs couleurs d''origine : le thème du tableau de bord ne modifie que les tuiles, jamais les visuels du rapport.',
  explanation_en = '"Use destination theme" applies the dashboard''s theme to the pinned visuals, and the dark theme gives every tile the same look. The reports keep their original colors: the dashboard theme only changes the tiles, never the visuals in the report.'
where id = '93973e61-69a8-4d24-b2e0-197b24f66812';

-- Question 190
update public.quiz_questions set
  question = 'Des rapports de clôture doivent afficher des données actualisées une fois par mois, puis figées jusqu''au mois suivant. Des rapports de suivi doivent afficher des données actualisées chaque jour. Chaque dataset suit une seule planification d''actualisation. Quel est le nombre minimal de datasets Power BI nécessaires ?',
  question_en = 'Closing reports must show data refreshed once a month, then frozen until the next month. Tracking reports must show data refreshed every day. Each dataset follows a single refresh schedule. What is the minimum number of Power BI datasets needed?',
  explanation = 'Une planification s''applique à tout le dataset : il en faut donc deux, l''un actualisé chaque mois, l''autre chaque jour. Le mode Import garde les données figées entre deux actualisations. DirectQuery interroge la source à chaque affichage : les données de clôture changeraient en cours de mois.',
  explanation_en = 'A schedule applies to the whole dataset, so you need two: one refreshed monthly, the other daily. Import mode keeps data frozen between refreshes. DirectQuery queries the source at each display, so the closing data would change during the month.'
where id = 'b7364e03-d075-462e-bb8b-b3630227809f';

-- Question 199
update public.quiz_questions set
  targets = '[{"correctPoolIndex": 2, "label": "① (calcule AllSales)"}, {"correctPoolIndex": 1, "label": "② (avant ''Products''[Product])"}]'::jsonb,
  targets_en = '[{"correctPoolIndex": 2, "label": "① (computes AllSales)"}, {"correctPoolIndex": 1, "label": "② (before ''Products''[Product])"}]'::jsonb,
  explanation = 'CALCULATE recalcule la somme dans un contexte de filtre modifié. ALLSELECTED(''Products''[Product]) retire le filtre du produit de la ligne, mais garde les filtres venus de l''extérieur du visuel, comme le filtre de niveau rapport. ALL ignorerait aussi ce filtre, et FILTER attend une table et une condition.',
  explanation_en = 'CALCULATE recomputes the sum under a modified filter context. ALLSELECTED(''Products''[Product]) removes the filter of the row''s product but keeps the filters coming from outside the visual, such as the report-level filter. ALL would ignore that filter too, and FILTER expects a table and a condition.'
where id = '4605ca8f-b147-48f0-807a-5bf975048db8';

-- Question 203
update public.quiz_questions set
  blanks = '[{"correctIndex": 0, "label": "Product Categories Sold = CALCULATE(  ⬚ ,", "options": ["DISTINCTCOUNT(''Product''[ProductCategory])", "COUNT(''Product''[ProductCategory])", "DISTINCTCOUNT(''Sales''[ProductID])", "SUM(''Sales''[SalesQuantity])"]}, {"correctIndex": 0, "label": "⬚  )", "options": ["''Sales''", "''Product''", "''Product''[ProductCategory]", "''Date''"]}]'::jsonb,
  blanks_en = '[{"correctIndex": 0, "label": "Product Categories Sold = CALCULATE(  ⬚ ,", "options": ["DISTINCTCOUNT(''Product''[ProductCategory])", "COUNT(''Product''[ProductCategory])", "DISTINCTCOUNT(''Sales''[ProductID])", "SUM(''Sales''[SalesQuantity])"]}, {"correctIndex": 0, "label": "⬚  )", "options": ["''Sales''", "''Product''", "''Product''[ProductCategory]", "''Date''"]}]'::jsonb,
  explanation = 'DISTINCTCOUNT(''Product''[ProductCategory]) compte les catégories distinctes. Passer ''Sales'' en filtre de CALCULATE limite Product aux produits qui ont des ventes dans la période sélectionnée. Avec ''Date'', toutes les catégories seraient comptées : Date filtre Sales, mais pas Product.',
  explanation_en = 'DISTINCTCOUNT(''Product''[ProductCategory]) counts distinct categories. Passing ''Sales'' as a CALCULATE filter limits Product to the products that have sales in the selected period. With ''Date'', every category would be counted: Date filters Sales, but not Product.'
where id = 'b6308d4c-e038-4195-86d4-4f01a44ce9e7';

-- Question 209
update public.quiz_questions set
  targets = '[{"correctPoolIndex": 3, "label": "① (FilterSegment)"}, {"correctPoolIndex": 1, "label": "② (deux conditions)"}, {"correctPoolIndex": 2, "label": "③ (Result)"}]'::jsonb,
  targets_en = '[{"correctPoolIndex": 3, "label": "① (FilterSegment)"}, {"correctPoolIndex": 1, "label": "② (two conditions)"}, {"correctPoolIndex": 2, "label": "③ (Result)"}]'::jsonb,
  explanation = 'FILTER parcourt la table Transaction Size et garde la ligne qui respecte les deux bornes réunies par AND (Min <= montant et Max >= montant). CALCULATE évalue ensuite le nom de la tranche avec ce filtre : il renvoie Small, Medium ou Large.',
  explanation_en = 'FILTER goes through the Transaction Size table and keeps the row that meets both bounds combined by AND (Min <= amount and Max >= amount). CALCULATE then evaluates the band name with that filter: it returns Small, Medium or Large.'
where id = '0f115b35-5ecd-44a5-87df-3d97781d57c6';

-- Question 212
update public.quiz_questions set
  targets = '[{"correctPoolIndex": 1, "label": "① (fonction externe)"}, {"correctPoolIndex": 2, "label": "② (à compter)"}, {"correctPoolIndex": 0, "label": "③ (retire les filtres de la table)"}]'::jsonb,
  targets_en = '[{"correctPoolIndex": 1, "label": "① (outer function)"}, {"correctPoolIndex": 2, "label": "② (to count)"}, {"correctPoolIndex": 0, "label": "③ (removes the table''s filters)"}]'::jsonb,
  explanation = 'CALCULATE(COUNTROWS(Customer), ALL(Customer), Customer[Email Address] = Email) compte toutes les lignes qui partagent l''e-mail courant. CALCULATE transforme la ligne courante en filtre, et ALL retire ce filtre pour porter sur toute la table. Une valeur supérieure à 1 signale un doublon.',
  explanation_en = 'CALCULATE(COUNTROWS(Customer), ALL(Customer), Customer[Email Address] = Email) counts all rows sharing the current email. CALCULATE turns the current row into a filter, and ALL removes that filter to cover the whole table. A value above 1 flags a duplicate.'
where id = 'd8762d59-056b-4293-b321-b93f89615ae2';

-- Question 216
update public.quiz_questions set
  blanks = '[{"correctIndex": 2, "label": "①", "options": ["ALL", "ALLEXCEPT", "CALCULATE", "DIVIDE", "FILTER"]}, {"correctIndex": 0, "label": "②", "options": ["ALL", "ALLEXCEPT", "CALCULATE", "DIVIDE", "FILTER"]}, {"correctIndex": 3, "label": "③", "options": ["ALL", "ALLEXCEPT", "CALCULATE", "DIVIDE", "FILTER"]}]'::jsonb,
  blanks_en = '[{"correctIndex": 2, "label": "①", "options": ["ALL", "ALLEXCEPT", "CALCULATE", "DIVIDE", "FILTER"]}, {"correctIndex": 0, "label": "②", "options": ["ALL", "ALLEXCEPT", "CALCULATE", "DIVIDE", "FILTER"]}, {"correctIndex": 3, "label": "③", "options": ["ALL", "ALLEXCEPT", "CALCULATE", "DIVIDE", "FILTER"]}]'::jsonb,
  explanation = 'CALCULATE recalcule la somme du revenu et ALL(ProductList[ProductCategory]) retire le filtre de catégorie : on obtient le revenu de toutes les catégories. DIVIDE rapporte ensuite le revenu de la catégorie à ce total. ALLEXCEPT attend d''abord une table, puis les colonnes dont on garde le filtre.',
  explanation_en = 'CALCULATE recomputes the revenue sum and ALL(ProductList[ProductCategory]) removes the category filter, giving the revenue of all categories. DIVIDE then divides the category''s revenue by that total. ALLEXCEPT expects a table first, then the columns whose filter is kept.'
where id = '29a0c6af-43c1-4b9f-94e6-e4cc2047a12e';

-- Question 221
update public.quiz_questions set
  question = 'La colonne UnitsInStock a le type Nombre entier, « Résumer par » (Summarize by) = Aucun, et contient 75 valeurs non vides dont 51 valeurs différentes. Complétez les affirmations.',
  question_en = 'The UnitsInStock column is typed Whole Number, has Summarize by = None, and contains 75 non-null values with 51 different values. Complete the statements.',
  blanks = '[{"correctIndex": 2, "label": "Ajoutée aux valeurs d''un visuel table, il y aura ⬚ dans la table.", "options": ["0 ligne", "1 ligne", "51 lignes", "75 lignes"]}, {"correctIndex": 1, "label": "Changer « Résumer par » puis l''ajouter à un visuel table va ⬚ le nombre de lignes.", "options": ["maintenir", "réduire", "augmenter"]}]'::jsonb,
  blanks_en = '[{"correctIndex": 2, "label": "Added to a table visual''s values, there will be ⬚ in the table.", "options": ["0 rows", "1 row", "51 rows", "75 rows"]}, {"correctIndex": 1, "label": "Changing Summarize by then adding it to a table visual will ⬚ the number of rows.", "options": ["maintain", "reduce", "increase"]}]'::jsonb,
  explanation = 'Un visuel table regroupe les lignes identiques : sans agrégation, il affiche une ligne par valeur différente, soit 51. Avec une agrégation (Somme par exemple), il ne reste qu''une seule ligne, le total : le nombre de lignes diminue.',
  explanation_en = 'A table visual groups identical rows: without aggregation, it shows one row per different value, i.e. 51. With an aggregation (Sum for example), only one row remains, the total: the number of rows goes down.'
where id = 'e7fc9667-2e87-41e3-b3df-19890ea476f1';

-- Question 223
update public.quiz_questions set
  question = 'Vous profilez des données dans Power Query Editor. Une table Reports contient une colonne State. La statistique de colonne indique : Count 75, Distinct 69, Unique 4 (4 % de valeurs vides). Complétez les affirmations.',
  question_en = 'You are profiling data in Power Query Editor. A Reports table has a State column. Column statistics show: Count 75, Distinct 69, Unique 4 (4% empty values). Complete the statements.'
where id = 'd60ddab8-727a-48d7-8f82-957b54d77c1c';

-- Question 228
update public.quiz_questions set
  blanks = '[{"correctIndex": 2, "label": "Le délai d''expiration par défaut de la connexion sera de ⬚.", "options": ["illimité", "une minute", "10 minutes"]}, {"correctIndex": 1, "label": "Le Navigateur affichera ⬚.", "options": ["toutes les tables", "uniquement les tables contenant des données", "uniquement les tables contenant des hiérarchies"]}]'::jsonb,
  blanks_en = '[{"correctIndex": 2, "label": "The default timeout for the connection will be ⬚.", "options": ["unlimited", "one minute", "10 minutes"]}, {"correctIndex": 1, "label": "The Navigator will display ⬚.", "options": ["all the tables", "only tables that contain data", "only tables that contain hierarchies"]}]'::jsonb,
  explanation = 'Sans valeur dans « Command timeout in minutes », la requête est annulée après 10 minutes, le délai par défaut. Quand « Navigate using full hierarchy » est décoché, le Navigateur affiche uniquement les tables dont les colonnes et les lignes contiennent des données.',
  explanation_en = 'With no value in "Command timeout in minutes", the query is canceled after 10 minutes, the default timeout. When "Navigate using full hierarchy" is unchecked, the Navigator only shows the tables whose columns and rows contain data.'
where id = 'dae1e5f0-c0bb-44f7-98d5-e5bfb12d9bad';

-- Question 229
update public.quiz_questions set
  blanks = '[{"correctIndex": 3, "label": "Row label (étiquette de ligne) :", "options": ["Cost Center", "Headcount", "ID", "Name"]}, {"correctIndex": 2, "label": "Key column (colonne clé) :", "options": ["Cost Center", "Headcount", "ID", "Name"]}, {"correctIndex": 1, "label": "Is featured table (table en vedette) :", "options": ["Non", "Oui"]}]'::jsonb,
  blanks_en = '[{"correctIndex": 3, "label": "Row label:", "options": ["Cost Center", "Headcount", "ID", "Name"]}, {"correctIndex": 2, "label": "Key column:", "options": ["Cost Center", "Headcount", "ID", "Name"]}, {"correctIndex": 1, "label": "Is featured table:", "options": ["No", "Yes"]}]'::jsonb,
  explanation = 'Il faut activer « Is featured table » (Oui), choisir la colonne clé unique (ID) et l''étiquette de ligne, c''est-à-dire le texte affiché dans la cellule Excel : Name, le nom de l''unité. À savoir : Microsoft a retiré les tables en vedette de Power BI Desktop en juin 2026.',
  explanation_en = 'You enable "Is featured table" (Yes), then choose the unique key column (ID) and the row label, meaning the text shown in the Excel cell: Name, the unit''s name. Good to know: Microsoft removed featured tables from Power BI Desktop in June 2026.'
where id = '71db94ad-eb2e-42d4-bd06-78955c1caea6';

-- Question 233
update public.quiz_questions set
  blanks = '[{"correctIndex": 0, "label": "Résumer Orders par les colonnes CustomerID, OrderID et OrderDate, avec la somme de SalesTotal, réduira la taille du modèle tout en conservant l''analyse actuelle possible.", "options": ["Oui", "Non"]}, {"correctIndex": 1, "label": "Supprimer la colonne CustomerID d''Orders réduira la taille du modèle tout en conservant l''analyse actuelle possible.", "options": ["Oui", "Non"]}, {"correctIndex": 0, "label": "Supprimer les colonnes UnitPrice et Discount d''Orders réduira la taille du modèle tout en conservant l''analyse actuelle possible.", "options": ["Oui", "Non"]}]'::jsonb,
  blanks_en = '[{"correctIndex": 0, "label": "Summarizing Orders by the CustomerID, OrderID, and OrderDate columns, with the sum of SalesTotal, will reduce the model size while still supporting the current analysis.", "options": ["Yes", "No"]}, {"correctIndex": 1, "label": "Removing the CustomerID column from Orders will reduce the model size while still supporting the current analysis.", "options": ["Yes", "No"]}, {"correctIndex": 0, "label": "Removing the UnitPrice and Discount columns from Orders will reduce the model size while still supporting the current analysis.", "options": ["Yes", "No"]}]'::jsonb,
  explanation = 'Résumer Orders garde une ligne par commande, avec son client, sa date et son total : les trois analyses restent possibles et le détail par produit disparaît. CustomerID doit rester : il sert à distinguer les nouveaux clients des clients récurrents. UnitPrice et Discount ne servent à aucune des trois analyses, SalesTotal suffit.',
  explanation_en = 'Summarizing Orders keeps one row per order, with its customer, date and total: all three analyses remain possible and the product detail disappears. CustomerID must stay: it tells new customers from repeat ones. UnitPrice and Discount are not used by any of the three analyses, SalesTotal is enough.'
where id = '6a89e8a2-dcc0-4105-a68d-717491559b0c';
