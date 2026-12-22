-- 19 new Power BI (PL-300) questions, authored from 23 single-answer practice
-- items (one screenshot was a duplicate). Several close items were merged into
-- one drag-and-drop or hotspot, and the single-answer originals were reworked
-- into a mix of formats: 7 hotspots, 6 matches, 6 choice questions (2 of them
-- multi-select). All are exam_only (Pro), none free.
--
-- Answers were checked rather than taken from the screenshots: on 6 of them
-- the ticked option was the test-taker's own (wrong) attempt.
--
-- Idempotent: each row has a stable source_ref (unique index
-- quiz_questions_source_ref_key), so re-running inserts nothing twice.
-- Positions continue after the current last Power BI question.
--
-- After applying: EXAM_QUESTION_COUNTS["power-bi"] in
-- src/data/certificationDomains.ts goes from 234 to 253.

-- ---------------------------------------------------------------------------
-- Hotspots
-- ---------------------------------------------------------------------------

-- 1. Last available inventory balance (semi-additive) - LASTNONBLANK
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-01', 'hotspot', 'model-data', true,
$$Votre modèle sémantique Power BI contient deux tables : FactInventory et DimDate. FactInventory contient une ligne par produit et par jour ouvré ; les soldes de stock ne sont PAS enregistrés le week-end. DimDate est la table de dates du modèle, reliée à FactInventory.

Vous devez créer une mesure qui affiche le dernier solde de stock disponible pour la période sélectionnée, y compris pour un mois qui se termine un week-end. Complétez la mesure DAX :

Last Balance =
CALCULATE (
  SUM ( FactInventory[Balance] ),
  ① ( ②, CALCULATE ( SUM ( FactInventory[Balance] ) ) )
)$$,
$$You have a Power BI semantic model that contains two tables: FactInventory and DimDate. FactInventory contains one row per product per weekday; inventory balances are NOT recorded on weekends. DimDate is the model's date table, related to FactInventory.

You need to create a measure that shows the last available inventory balance for the selected period, including for a month that ends on a weekend. Complete the DAX measure:

Last Balance =
CALCULATE (
  SUM ( FactInventory[Balance] ),
  ① ( ②, CALCULATE ( SUM ( FactInventory[Balance] ) ) )
)$$,
$$[{"label":"①","options":["FIRSTNONBLANK","LASTNONBLANK","EOMONTH","NETWORKDAYS"],"correctIndex":1},
  {"label":"②","options":["'DimDate'[Date]","FactInventory[ProductKey]","FactInventory[Balance]"],"correctIndex":0}]$$::jsonb,
$$[{"label":"①","options":["FIRSTNONBLANK","LASTNONBLANK","EOMONTH","NETWORKDAYS"],"correctIndex":1},
  {"label":"②","options":["'DimDate'[Date]","FactInventory[ProductKey]","FactInventory[Balance]"],"correctIndex":0}]$$::jsonb,
$$Un solde de stock est semi-additif : on ne l'additionne pas dans le temps, on prend la dernière valeur connue. LASTNONBLANK('DimDate'[Date], …) parcourt les dates de la période et garde la dernière pour laquelle l'expression n'est pas vide, c'est-à-dire le dernier jour ouvré qui a un solde. EOMONTH renverrait la fin du mois, qui peut tomber un samedi ou un dimanche sans aucune ligne : le résultat serait vide. FIRSTNONBLANK donne le premier solde de la période, pas le dernier. NETWORKDAYS compte des jours ouvrés, il ne filtre aucune date. Pour ②, il faut la colonne de dates de la table de dates : itérer sur ProductKey ou sur Balance renverrait un produit ou un montant, pas une date.$$,
$$An inventory balance is semi-additive: you don't sum it over time, you take the last known value. LASTNONBLANK('DimDate'[Date], …) walks the dates of the period and keeps the last one for which the expression isn't blank, i.e. the last weekday that has a balance. EOMONTH would return the end of the month, which can fall on a Saturday or Sunday with no rows at all: the result would be blank. FIRSTNONBLANK returns the first balance of the period, not the last. NETWORKDAYS counts working days and filters no date. For ②, you need the date table's date column: iterating over ProductKey or Balance would return a product or an amount, not a date.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 2. Average price across all regions - CALCULATE / AVERAGE / REMOVEFILTERS
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-02', 'hotspot', 'model-data', true,
$$Votre modèle sémantique Power BI contient une table Table1 avec cinq colonnes : Sales Date, Product ID, Quantity, Item Price et Region.

Vous devez créer une mesure Avg Price - All Regions qui calcule le prix moyen des articles vendus, toutes régions confondues, même quand un visuel ou un segment filtre une région. Complétez la mesure :

Avg Price - All Regions =
① ( ② ( Table1[Item Price] ), ③ ( Table1[Region] ) )$$,
$$You have a Power BI semantic model that contains a table named Table1 with five columns: Sales Date, Product ID, Quantity, Item Price and Region.

You need to create a measure named Avg Price - All Regions that calculates the average item price for items sold across all regions, even when a visual or a slicer filters a region. Complete the measure:

Avg Price - All Regions =
① ( ② ( Table1[Item Price] ), ③ ( Table1[Region] ) )$$,
$$[{"label":"①","options":["CALCULATETABLE","SUMMARIZE","CALCULATE"],"correctIndex":2},
  {"label":"②","options":["MEDIAN","AVERAGE","SUM","AVERAGEX"],"correctIndex":1},
  {"label":"③","options":["KEEPFILTERS","VALUES","REMOVEFILTERS","SELECTEDVALUE"],"correctIndex":2}]$$::jsonb,
$$[{"label":"①","options":["CALCULATETABLE","SUMMARIZE","CALCULATE"],"correctIndex":2},
  {"label":"②","options":["MEDIAN","AVERAGE","SUM","AVERAGEX"],"correctIndex":1},
  {"label":"③","options":["KEEPFILTERS","VALUES","REMOVEFILTERS","SELECTEDVALUE"],"correctIndex":2}]$$::jsonb,
$$CALCULATE évalue une expression scalaire dans un contexte de filtre modifié : c'est ce qu'il faut pour une mesure. CALCULATETABLE et SUMMARIZE renvoient une table, pas une valeur. AVERAGE fait la moyenne d'une colonne ; MEDIAN donnerait la médiane, SUM un total, et AVERAGEX attend une table puis une expression. REMOVEFILTERS(Table1[Region]) retire le filtre posé sur la région, donc la moyenne porte sur toutes les régions. KEEPFILTERS ferait l'inverse (conserver le filtre), et VALUES renverrait les seules régions visibles.$$,
$$CALCULATE evaluates a scalar expression under a modified filter context: that's what a measure needs. CALCULATETABLE and SUMMARIZE return a table, not a value. AVERAGE averages a column; MEDIAN would return the median, SUM a total, and AVERAGEX expects a table and then an expression. REMOVEFILTERS(Table1[Region]) clears the filter on region, so the average covers every region. KEEPFILTERS would do the opposite (keep the filter), and VALUES would return only the visible regions.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 3. FILTER(ALL('Date'), Year = 2019) overrides a visual filtered on 2018
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-03', 'hotspot', 'model-data', true,
$$Votre modèle Power BI contient une table Sales reliée à une table Date. Vous avez une mesure [Total Sales] qui agrège les valeurs de Sales. Vous créez la mesure suivante :

LastYearSales =
CALCULATE (
  [Total Sales],
  FILTER ( ALL ( 'Date' ), 'Date'[Year] = 2019 )
)

Vous ajoutez [LastYearSales] à un visuel filtré sur [Year] = 2018. Complétez l'analyse :$$,
$$You have a Power BI model that contains a Sales table related to a Date table. You have a measure named [Total Sales] that aggregates values from Sales. You create the following measure:

LastYearSales =
CALCULATE (
  [Total Sales],
  FILTER ( ALL ( 'Date' ), 'Date'[Year] = 2019 )
)

You add [LastYearSales] to a visual filtered by [Year] = 2018. Complete the analysis:$$,
$$[{"label":"Valeur affichée pour [LastYearSales] :","options":["Rien (vide)","Le total des ventes de 2018","Le total des ventes de 2018 et 2019","Le total des ventes de 2019"],"correctIndex":3},
  {"label":"Élément de la formule qui fait ignorer le filtre 2018 du visuel :","options":["[Total Sales]","'Date'[Year] = 2019","ALL ( 'Date' )"],"correctIndex":2}]$$::jsonb,
$$[{"label":"Value displayed for [LastYearSales]:","options":["Nothing (blank)","The total sales for 2018","The total sales for 2018 and 2019","The total sales for 2019"],"correctIndex":3},
  {"label":"Part of the formula that makes the visual's 2018 filter ignored:","options":["[Total Sales]","'Date'[Year] = 2019","ALL ( 'Date' )"],"correctIndex":2}]$$::jsonb,
$$ALL('Date') renvoie toutes les lignes de la table Date, sans tenir compte du filtre 2018 du visuel. FILTER garde ensuite les lignes de 2019, et CALCULATE remplace le filtre existant sur Date par ce nouveau filtre. Le visuel affiche donc le total des ventes de 2019, quelle que soit l'année filtrée. Sans ALL, FILTER partirait des seules lignes de 2018 et ne trouverait aucune ligne de 2019 : le résultat serait vide.$$,
$$ALL('Date') returns every row of the Date table, ignoring the visual's 2018 filter. FILTER then keeps the 2019 rows, and CALCULATE replaces the existing filter on Date with this new one. The visual therefore shows total sales for 2019, whichever year is filtered. Without ALL, FILTER would start from the 2018 rows only and find no 2019 row: the result would be blank.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 4. Sales -> Sales Detail relationship configuration
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-04', 'hotspot', 'model-data', true,
$$Vous devez créer une relation entre deux tables d'un modèle Power BI : Sales et Sales Detail. Pour chaque ligne de Sales, il existe au moins une ligne, et souvent plusieurs, dans Sales Detail. Chaque ligne de Sales Detail appartient à une seule vente.

Configurez la relation en suivant les bonnes pratiques de modélisation.$$,
$$You need to create a relationship between two tables of a Power BI data model: Sales and Sales Detail. For every row in Sales there is at least one row, and often several, in Sales Detail. Each Sales Detail row belongs to a single sale.

Configure the relationship following modeling best practices.$$,
$$[{"label":"Cardinalité :","options":["Un-à-un (1:1)","Plusieurs-à-plusieurs (*:*)","Un-à-plusieurs (1:*)"],"correctIndex":2},
  {"label":"Côté « un » de la relation :","options":["Sales Detail","Sales"],"correctIndex":1},
  {"label":"Direction du filtrage croisé :","options":["Unique (Single)","Les deux (Both)"],"correctIndex":0}]$$::jsonb,
$$[{"label":"Cardinality:","options":["One-to-one (1:1)","Many-to-many (*:*)","One-to-many (1:*)"],"correctIndex":2},
  {"label":"\"One\" side of the relationship:","options":["Sales Detail","Sales"],"correctIndex":1},
  {"label":"Cross-filter direction:","options":["Single","Both"],"correctIndex":0}]$$::jsonb,
$$Une vente a une ou plusieurs lignes de détail, et chaque ligne de détail appartient à une seule vente : la relation est un-à-plusieurs, du côté « un » Sales vers le côté « plusieurs » Sales Detail. Un-à-un ne permet qu'une ligne de détail par vente ; plusieurs-à-plusieurs ne sert que lorsque aucun des deux côtés n'a de clé unique. La direction Unique (Sales filtre Sales Detail) est la valeur par défaut et la bonne pratique : le filtrage dans les deux sens ralentit le modèle et peut créer des ambiguïtés, on ne l'active que pour un besoin précis.$$,
$$A sale has one or more detail lines, and each detail line belongs to a single sale: the relationship is one-to-many, from the "one" side Sales to the "many" side Sales Detail. One-to-one allows only one detail line per sale; many-to-many is only for when neither side has a unique key. Single direction (Sales filters Sales Detail) is the default and the best practice: bidirectional filtering slows the model and can create ambiguity, so you only enable it for a specific need.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 5. YTD measure: keep Products filters, drop Sales and Date filters
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-05', 'hotspot', 'model-data', true,
$$Votre modèle Power BI contient les tables Sales, Products et Date. Sales a une relation plusieurs-à-un vers Products, et sa colonne DateKey référence la table Date.

Vous devez créer une mesure de cumul annuel (YTD) : la somme de Sales[SalesAmount] du début de l'année jusqu'au dernier jour du mois dans le contexte de filtre. Exigences :
- la mesure doit être affectée par le contexte de filtre sur Products ;
- la mesure ne doit PAS être affectée par le contexte de filtre sur Sales ;
- la mesure doit ignorer les filtres sur Date, sauf ceux nécessaires pour déterminer la période en cours du calcul YTD.

Complétez la formule :

Sales YTD =
CALCULATE (
  TOTALYTD ( SUM ( Sales[SalesAmount] ), 'Date'[Date] ),
  ①,
  ②
)$$,
$$You have a Power BI model that contains the Sales, Products and Date tables. Sales has a many-to-one relationship to Products, and its DateKey column references the Date table.

You need to create a year-to-date (YTD) measure: the sum of Sales[SalesAmount] from the beginning of the year to the last day of the month in the filter context. Requirements:
- the measure must be affected by the filter context on Products;
- the measure must NOT be affected by the filter context on Sales;
- the measure must ignore filters on Date, except those required to determine the current period for the YTD calculation.

Complete the formula:

Sales YTD =
CALCULATE (
  TOTALYTD ( SUM ( Sales[SalesAmount] ), 'Date'[Date] ),
  ①,
  ②
)$$,
$$[{"label":"①","options":["REMOVEFILTERS ( Products )","ALLEXCEPT ( Products, Products[Category] )","REMOVEFILTERS ( Sales )"],"correctIndex":2},
  {"label":"②","options":["REMOVEFILTERS ( 'Date' )","REMOVEFILTERS ( Products )","KEEPFILTERS ( Products )"],"correctIndex":0}]$$::jsonb,
$$[{"label":"①","options":["REMOVEFILTERS ( Products )","ALLEXCEPT ( Products, Products[Category] )","REMOVEFILTERS ( Sales )"],"correctIndex":2},
  {"label":"②","options":["REMOVEFILTERS ( 'Date' )","REMOVEFILTERS ( Products )","KEEPFILTERS ( Products )"],"correctIndex":0}]$$::jsonb,
$$Chaque exigence correspond à un argument. Le filtre sur Products doit rester actif : on exclut donc REMOVEFILTERS(Products) et ALLEXCEPT(Products, Products[Category]), qui retire tous les filtres de Products sauf la catégorie. REMOVEFILTERS(Sales) neutralise les filtres posés directement sur les colonnes de Sales (deuxième exigence). REMOVEFILTERS('Date') répond à la troisième : TOTALYTD gère lui-même la période à cumuler à partir de 'Date'[Date]. KEEPFILTERS(Products) ne retire rien et laisse les filtres de Date en place. Remarque : dans un vrai modèle, retirer tous les filtres de Date avant TOTALYTD fait calculer le cumul sur la dernière date de la table ; on laisse souvent TOTALYTD gérer seul le contexte de dates. Ici, c'est la seule combinaison qui respecte les trois exigences de l'énoncé.$$,
$$Each requirement maps to one argument. The Products filter must stay active, which rules out REMOVEFILTERS(Products) and ALLEXCEPT(Products, Products[Category]), which removes every Products filter except category. REMOVEFILTERS(Sales) clears filters set directly on Sales columns (second requirement). REMOVEFILTERS('Date') covers the third: TOTALYTD itself handles the period to accumulate from 'Date'[Date]. KEEPFILTERS(Products) removes nothing and leaves the Date filters in place. Note: in a real model, removing every Date filter before TOTALYTD makes the total compute at the table's last date; TOTALYTD is often left to handle the date context on its own. Here, it is the only combination that meets all three stated requirements.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 6. 950 MB model: which rows/columns can go
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-06', 'hotspot', 'model-data', true,
$$Vous créez un modèle Power BI qui contient les ventes des cinq dernières années. Le modèle pèse 950 Mo et la table Sales contient cinq millions de lignes, avec notamment les colonnes Sale Date, Product Category et Product Status (actif ou inactif).

Vous devez réduire au maximum la taille du modèle tout en permettant ces analyses :
- les ventes de l'année en cours et de l'année précédente pour tous les produits actifs ;
- les ventes de l'année en cours par catégorie de produits, tous produits confondus.

Que devez-vous faire ?$$,
$$You create a Power BI model that contains sales for the last five years. The model is 950 MB and the Sales table contains five million rows, including the columns Sale Date, Product Category and Product Status (active or inactive).

You need to minimize the model size while still supporting these analyses:
- current and previous year sales for all active products;
- current year sales by product category, across all products.

What should you do?$$,
$$[{"label":"Lignes à supprimer :","options":["Les ventes des produits inactifs","Les ventes de plus de deux ans","Aucune ligne"],"correctIndex":1},
  {"label":"Colonne à supprimer :","options":["Product Status","Sale Date","Aucune des deux"],"correctIndex":2}]$$::jsonb,
$$[{"label":"Rows to remove:","options":["Sales of inactive products","Sales older than two years","No rows"],"correctIndex":1},
  {"label":"Column to remove:","options":["Product Status","Sale Date","Neither"],"correctIndex":2}]$$::jsonb,
$$Les deux analyses ne remontent pas au-delà de l'année précédente : les ventes de plus de deux ans ne servent à rien, et les supprimer retire environ trois années sur cinq. Les produits inactifs, eux, doivent rester : la deuxième analyse porte sur tous les produits de l'année en cours. Aucune des deux colonnes ne peut partir : Product Status sert à isoler les produits actifs, et Sale Date à distinguer l'année en cours de la précédente.$$,
$$Neither analysis goes back further than the previous year: sales older than two years serve no purpose, and removing them drops about three of the five years. Inactive products must stay: the second analysis covers every product in the current year. Neither column can go: Product Status isolates the active products, and Sale Date separates the current year from the previous one.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 7. Sensor readings: group by hour in Power Query
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, blanks, blanks_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-07', 'hotspot', 'prepare-data', true,
$$Votre modèle Power BI contient les données de 500 capteurs qui envoient un relevé de température chaque minute. Les rapports affichent la température moyenne de chaque capteur heure par heure, et jamais les relevés bruts à la minute.

Vous devez réduire la taille du modèle pour améliorer les performances. Complétez la solution :$$,
$$You have a Power BI model that contains data from 500 sensors that return a temperature reading each minute. The reports show the average temperature of each sensor for every hour, and never the raw per-minute readings.

You need to reduce the size of the model to improve performance. Complete the solution:$$,
$$[{"label":"Où agir :","options":["Dans un filtre de rapport","Dans les visuels","Dans Power Query"],"correctIndex":2},
  {"label":"Transformation :","options":["Filtrer les lignes","Regrouper par","Pivoter la colonne"],"correctIndex":1},
  {"label":"Regroupement et agrégation :","options":["Par capteur et par heure, moyenne de la température","Par heure seulement, somme de la température","Par capteur et par minute, moyenne de la température"],"correctIndex":0}]$$::jsonb,
$$[{"label":"Where to act:","options":["In a report filter","In the visuals","In Power Query"],"correctIndex":2},
  {"label":"Transformation:","options":["Filter rows","Group by","Pivot column"],"correctIndex":1},
  {"label":"Grouping and aggregation:","options":["By sensor and by hour, average temperature","By hour only, sum of temperature","By sensor and by minute, average temperature"],"correctIndex":0}]$$::jsonb,
$$Seul un traitement en amont, dans Power Query, réduit ce qui est chargé dans le modèle. Un filtre de rapport ou un regroupement dans les visuels laisse toutes les lignes en mémoire. « Regrouper par » capteur et par heure, avec la moyenne de la température, remplace 60 relevés par une seule ligne : le modèle est environ 60 fois plus petit et contient exactement ce que les rapports affichent. Regrouper par heure seulement mélangerait les 500 capteurs (et une somme de températures n'a pas de sens) ; regrouper par minute ne réduirait rien.$$,
$$Only upstream processing, in Power Query, reduces what is loaded into the model. A report filter or grouping in the visuals keeps every row in memory. "Group by" sensor and by hour, with the average temperature, replaces 60 readings with a single row: the model is about 60 times smaller and holds exactly what the reports show. Grouping by hour only would mix all 500 sensors (and a sum of temperatures is meaningless); grouping by minute would reduce nothing.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- ---------------------------------------------------------------------------
-- Drag-and-drop (match)
-- ---------------------------------------------------------------------------

-- 8. Star schema: destination table of each field
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-08', 'match', 'model-data', true,
$$Dans l'éditeur Power Query de Power BI Desktop, vous devez transformer deux tables plates en schémas en étoile correctement formés :
- table des ventes : ProductName, ProductID, SalesDate, SalesAmount ;
- table des relevés : LocationName, LocationID, Temperature, DateTime.

Faites glisser la table de destination de chaque champ.$$,
$$In Power Query Editor in Power BI Desktop, you need to convert two flat tables into properly formed star schemas:
- sales table: ProductName, ProductID, SalesDate, SalesAmount;
- readings table: LocationName, LocationID, Temperature, DateTime.

Drag the destination table of each field.$$,
$$["Product Dimension","Product Fact","Sales Dimension","Sales Fact","Location Dimension","Location Fact","Temperature Measurements Fact","Date Dimension"]$$::jsonb,
$$["Product Dimension","Product Fact","Sales Dimension","Sales Fact","Location Dimension","Location Fact","Temperature Measurements Fact","Date Dimension"]$$::jsonb,
$$[{"label":"SalesAmount :","correctPoolIndex":3},
  {"label":"ProductName :","correctPoolIndex":0},
  {"label":"LocationName :","correctPoolIndex":4},
  {"label":"Temperature :","correctPoolIndex":6}]$$::jsonb,
$$[{"label":"SalesAmount:","correctPoolIndex":3},
  {"label":"ProductName:","correctPoolIndex":0},
  {"label":"LocationName:","correctPoolIndex":4},
  {"label":"Temperature:","correctPoolIndex":6}]$$::jsonb,
$$Dans un schéma en étoile, les tables de faits contiennent les mesures numériques de chaque événement, et les dimensions les attributs descriptifs qui servent à filtrer et regrouper. SalesAmount est un montant par vente : il va dans Sales Fact. Temperature est la valeur mesurée par relevé : elle va dans Temperature Measurements Fact. ProductName et LocationName décrivent un produit et un lieu : ils vont dans Product Dimension et Location Dimension. Les ID (ProductID, LocationID) servent de clés entre faits et dimensions. « Product Fact », « Sales Dimension » et « Location Fact » inversent les rôles.$$,
$$In a star schema, fact tables hold the numeric measures of each event, and dimensions hold the descriptive attributes used to filter and group. SalesAmount is an amount per sale: it goes in Sales Fact. Temperature is the value measured per reading: it goes in Temperature Measurements Fact. ProductName and LocationName describe a product and a location: they go in Product Dimension and Location Dimension. The IDs (ProductID, LocationID) are the keys between facts and dimensions. "Product Fact", "Sales Dimension" and "Location Fact" swap the roles.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 9. Power Query transforms: Replace Values, Pivot Column
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-09', 'match', 'prepare-data', true,
$$Vous préparez deux requêtes dans l'éditeur Power Query de Power BI Desktop. Faites glisser la transformation à utiliser pour chaque besoin.$$,
$$You are preparing two queries in Power Query Editor in Power BI Desktop. Drag the transform to use for each need.$$,
$$["Remplacer les valeurs (Replace Values)","Remplacer les erreurs (Replace Errors)","Remplir vers le bas (Fill Down)","Nettoyer (Clean)","Pivoter la colonne (Pivot Column)","Dépivoter les colonnes (Unpivot)","Transposer (Transpose)","Utiliser la première ligne pour les en-têtes (Promote Headers)"]$$::jsonb,
$$["Replace Values","Replace Errors","Fill Down","Clean","Pivot Column","Unpivot Columns","Transpose","Promote Headers"]$$::jsonb,
$$[{"label":"La colonne A contient des valeurs vides et des null : convertir toutes les valeurs vides en null :","correctPoolIndex":0},
  {"label":"Un fichier Excel liste une catégorie et une sous-catégorie par ligne : obtenir une colonne par catégorie avec le nombre de sous-catégories :","correctPoolIndex":4}]$$::jsonb,
$$[{"label":"Column A contains blank and null values: convert all blank values to null:","correctPoolIndex":0},
  {"label":"An Excel file lists one category and one subcategory per row: get one column per category with the count of subcategories:","correctPoolIndex":4}]$$::jsonb,
$$Remplacer les valeurs, avec une valeur à rechercher vide et null comme valeur de remplacement, convertit tous les vides en null. Nettoyer supprime les caractères non imprimables, Remplir vers le bas recopie la valeur du dessus dans les null, et Remplacer les erreurs ne traite que les cellules en erreur. Pivoter la colonne Catégorie, avec la sous-catégorie comme valeur et l'agrégation Nombre, crée une colonne par catégorie qui contient le nombre de sous-catégories. Dépivoter fait l'inverse (colonnes vers lignes), et Transposer échange lignes et colonnes sans rien compter.$$,
$$Replace Values, with an empty value to find and null as the replacement, converts every blank to null. Clean removes non-printable characters, Fill Down copies the value above into nulls, and Replace Errors only handles cells in error. Pivoting the Category column, with subcategory as the value and the Count aggregation, creates one column per category containing the count of subcategories. Unpivot does the opposite (columns to rows), and Transpose swaps rows and columns without counting anything.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 10. Merge join kinds: resulting employee IDs
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-10', 'match', 'prepare-data', true,
$$Dans l'éditeur Power Query, Query1 contient les employés d'ID 1 à 10 et Query2 les employés d'ID 5 à 15. Vous fusionnez Query1 (à gauche) avec Query2 (à droite) sur l'ID d'employé.

Faites glisser les ID d'employés présents dans le résultat pour chaque type de jointure.$$,
$$In Power Query Editor, Query1 contains employees with IDs 1 through 10 and Query2 contains employees with IDs 5 through 15. You merge Query1 (left) with Query2 (right) on employee ID.

Drag the employee IDs present in the result for each join kind.$$,
$$["1 à 10","5 à 10","5 à 15","11 à 15","1 à 15","1 à 4"]$$::jsonb,
$$["1 through 10","5 through 10","5 through 15","11 through 15","1 through 15","1 through 4"]$$::jsonb,
$$[{"label":"Externe gauche (Left outer) :","correctPoolIndex":0},
  {"label":"Interne (Inner) :","correctPoolIndex":1},
  {"label":"Anti droite (Right anti) :","correctPoolIndex":3},
  {"label":"Externe entière (Full outer) :","correctPoolIndex":4}]$$::jsonb,
$$[{"label":"Left outer:","correctPoolIndex":0},
  {"label":"Inner:","correctPoolIndex":1},
  {"label":"Right anti:","correctPoolIndex":3},
  {"label":"Full outer:","correctPoolIndex":4}]$$::jsonb,
$$Externe gauche garde toutes les lignes de la table de gauche (1 à 10) et ajoute les correspondances de droite quand elles existent. Interne ne garde que les ID présents des deux côtés (5 à 10). Anti droite garde les lignes de droite sans correspondance à gauche (11 à 15). Externe entière garde toutes les lignes des deux tables (1 à 15). « 1 à 4 » serait le résultat d'une jointure Anti gauche, et « 5 à 15 » celui d'une Externe droite.$$,
$$Left outer keeps every row of the left table (1 through 10) and adds matching right rows when they exist. Inner keeps only IDs present on both sides (5 through 10). Right anti keeps right rows with no match on the left (11 through 15). Full outer keeps every row of both tables (1 through 15). "1 through 4" would be the result of a Left anti join, and "5 through 15" that of a Right outer join.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 11. Workspace roles, least privilege
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-11', 'match', 'manage-secure', true,
$$Vous administrez un espace de travail Power BI nommé Workspace1. Attribuez à chaque utilisateur le rôle d'espace de travail qui respecte le principe du moindre privilège.$$,
$$You manage a Power BI workspace named Workspace1. Assign each user the workspace role that follows the principle of least privilege.$$,
$$["Admin","Contributor (Contributeur)","Member (Membre)","Viewer (Lecteur)"]$$::jsonb,
$$["Admin","Contributor","Member","Viewer"]$$::jsonb,
$$[{"label":"User1 (publier des modèles sémantiques et supprimer des rapports) :","correctPoolIndex":1},
  {"label":"User2 (consulter les rapports et interagir avec, sans rien modifier) :","correctPoolIndex":3},
  {"label":"User3 (ajouter des utilisateurs avec un rôle inférieur et partager des éléments) :","correctPoolIndex":2},
  {"label":"User4 (supprimer l'espace de travail et gérer les autres administrateurs) :","correctPoolIndex":0}]$$::jsonb,
$$[{"label":"User1 (publish semantic models and delete reports):","correctPoolIndex":1},
  {"label":"User2 (view and interact with reports, without changing anything):","correctPoolIndex":3},
  {"label":"User3 (add users with a lower role and share items):","correctPoolIndex":2},
  {"label":"User4 (delete the workspace and manage other admins):","correctPoolIndex":0}]$$::jsonb,
$$Viewer permet seulement de consulter le contenu et d'interagir avec. Contributor ajoute la création, la publication, la modification et la suppression du contenu (rapports, modèles sémantiques) : c'est le minimum pour User1. Member peut en plus ajouter des utilisateurs avec un rôle égal ou inférieur, partager des éléments et publier l'application. Seul Admin peut supprimer l'espace de travail et ajouter ou retirer d'autres administrateurs.$$,
$$Viewer can only view and interact with content. Contributor adds creating, publishing, editing and deleting content (reports, semantic models): that's the minimum for User1. Member can also add users with an equal or lower role, share items and publish the app. Only Admin can delete the workspace and add or remove other admins.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 12. Report features: Analyze, data labels
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-12', 'match', 'visualize-analyze', true,
$$Vous travaillez sur des rapports Power BI. Faites glisser la fonctionnalité à utiliser pour chaque besoin.$$,
$$You are working on Power BI reports. Drag the feature to use for each need.$$,
$$["Analyser : Rechercher où cette distribution est différente","Rechercher des anomalies","Projecteur (Spotlight)","Résumer (Summarize)","Étiquettes de données","Titre","Axe Y"]$$::jsonb,
$$["Analyze: Find where this distribution is different","Find anomalies","Spotlight","Summarize","Data labels","Title","Y-axis"]$$::jsonb,
$$[{"label":"Rapport d'une école, histogramme de l'assiduité moyenne par niveau : analyser les causes des écarts entre niveaux, sans ajouter de visuel à la page :","correctPoolIndex":0},
  {"label":"Histogramme : afficher la valeur de chaque barre au-dessus de la colonne :","correctPoolIndex":4}]$$::jsonb,
$$[{"label":"School report, bar chart of average attendance by grade: analyze the causes of differences across grades, without adding a visual to the page:","correctPoolIndex":0},
  {"label":"Column chart: show the value of each bar above the column:","correctPoolIndex":4}]$$::jsonb,
$$Clic droit sur une barre, puis Analyser > « Rechercher où cette distribution est différente » : Power BI cherche les champs qui expliquent l'écart et affiche le résultat dans une fenêtre, sans rien ajouter à la page. Rechercher des anomalies ne s'applique qu'aux graphiques en courbes sur une série temporelle, Projecteur met simplement un visuel en avant, et Résumer crée un nouveau visuel de narration. Les étiquettes de données affichent la valeur de chaque barre sur la colonne ; le titre et les axes ne montrent pas les valeurs individuelles.$$,
$$Right-click a bar, then Analyze > "Find where this distribution is different": Power BI looks for the fields that explain the difference and shows the result in a window, without adding anything to the page. Find anomalies only applies to line charts over a time series, Spotlight just highlights a visual, and Summarize creates a new narrative visual. Data labels show each bar's value on the column; the title and axes don't show individual values.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 13. Visual calculations: PREVIOUS, RUNNINGSUM
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, pool, pool_en, targets, targets_en, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-13', 'match', 'visualize-analyze', true,
$$Vous construisez un rapport de ventes avec des calculs visuels DAX. Faites glisser l'expression de calcul visuel qui convient à chaque visuel.$$,
$$You are building a sales report with DAX visual calculations. Drag the visual calculation expression that fits each visual.$$,
$$["[Profit] - PREVIOUS ( [Profit] )","[Profit] - NEXT ( [Profit] )","MOVINGAVERAGE ( [Profit], 2 )","RUNNINGSUM ( [Units Sold] )","MOVINGAVERAGE ( [Units Sold], 2 )"]$$::jsonb,
$$["[Profit] - PREVIOUS ( [Profit] )","[Profit] - NEXT ( [Profit] )","MOVINGAVERAGE ( [Profit], 2 )","RUNNINGSUM ( [Units Sold] )","MOVINGAVERAGE ( [Units Sold], 2 )"]$$::jsonb,
$$[{"label":"Matrice du profit par trimestre : comparer le profit de chaque trimestre à celui du trimestre précédent :","correctPoolIndex":0},
  {"label":"Table des unités vendues : afficher le total cumulé à chaque ligne :","correctPoolIndex":3}]$$::jsonb,
$$[{"label":"Matrix of profit by quarter: compare each quarter's profit with the previous quarter's:","correctPoolIndex":0},
  {"label":"Table of units sold: show the cumulative total on each row:","correctPoolIndex":3}]$$::jsonb,
$$PREVIOUS renvoie la valeur de la ligne précédente du visuel : [Profit] - PREVIOUS([Profit]) donne l'écart avec le trimestre d'avant (c'est le modèle « Versus previous »). NEXT regarde la ligne suivante, et MOVINGAVERAGE calcule une moyenne glissante, pas une comparaison. RUNNINGSUM additionne les valeurs depuis la première ligne jusqu'à la ligne courante : c'est le modèle « Running sum », qui donne le total cumulé.$$,
$$PREVIOUS returns the value from the visual's previous row: [Profit] - PREVIOUS([Profit]) gives the difference with the quarter before (the "Versus previous" template). NEXT looks at the following row, and MOVINGAVERAGE computes a rolling average, not a comparison. RUNNINGSUM adds up values from the first row to the current one: that's the "Running sum" template, which gives the cumulative total.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- ---------------------------------------------------------------------------
-- Choice questions
-- ---------------------------------------------------------------------------

-- 14. Date table for DATEADD (3 answers)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-14', 'choice', 'model-data', true,
$$Votre modèle sémantique Power BI contient une table Sales avec une colonne Date. Vous créez une mesure de croissance des ventes d'une année sur l'autre :

YoY Sales Growth % =
( [Total Sales] - CALCULATE ( [Total Sales], DATEADD ( 'Sales'[Date], -1, YEAR ) ) )
/ CALCULATE ( [Total Sales], DATEADD ( 'Sales'[Date], -1, YEAR ) )

Vous devez configurer le modèle pour que le calcul fonctionne correctement, en limitant la taille du modèle. Quelles sont les trois actions à effectuer ?$$,
$$You have a Power BI semantic model that contains a Sales table with a Date column. You create a year-over-year sales growth measure:

YoY Sales Growth % =
( [Total Sales] - CALCULATE ( [Total Sales], DATEADD ( 'Sales'[Date], -1, YEAR ) ) )
/ CALCULATE ( [Total Sales], DATEADD ( 'Sales'[Date], -1, YEAR ) )

You need to configure the model so that the calculation works correctly, while limiting the size of the model. Which three actions should you take?$$,
$$["Créer une relation entre la nouvelle table et la table Sales sur la colonne Date.","Ajouter une table de dates qui contient chaque jour du 01/01/2020 au 31/12/2021.","Créer une nouvelle table qui contient la colonne Date de la table Sales.","Ajouter la colonne Date de la table Sales à une autre table existante du modèle.","Marquer la nouvelle table comme table de dates, sur sa colonne Date."]$$::jsonb,
$$["Create a relationship between the new table and the Sales table on the Date column.","Add a date table that contains every day between 1/1/2020 and 12/31/2021.","Create a new table that contains the Date column from the Sales table.","Add the Date column from the Sales table to another existing table in the model.","Mark the new table as a date table, on its Date column."]$$::jsonb,
'{0,2,4}',
$$Les fonctions de time intelligence comme DATEADD ont besoin d'une table de dates dédiée, reliée aux faits et marquée comme table de dates. On crée donc une table à partir des dates de Sales, on la relie à Sales sur Date, puis on la marque comme table de dates. Une plage figée du 01/01/2020 au 31/12/2021 ne couvre pas forcément les données et doit être maintenue à la main. Ajouter la colonne Date à une autre table ne crée pas de table de dates. Bon à savoir : « Marquer comme table de dates » exige des dates uniques et continues. En pratique, on génère la table avec CALENDAR(MIN(Sales[Date]), MAX(Sales[Date])) ou CALENDARAUTO() pour n'avoir aucun trou.$$,
$$Time intelligence functions such as DATEADD need a dedicated date table, related to the facts and marked as a date table. So you create a table from the Sales dates, relate it to Sales on Date, then mark it as a date table. A fixed range from 1/1/2020 to 12/31/2021 doesn't necessarily cover the data and must be maintained by hand. Adding the Date column to another table doesn't create a date table. Good to know: "Mark as date table" requires unique, contiguous dates. In practice, you generate the table with CALENDAR(MIN(Sales[Date]), MAX(Sales[Date])) or CALENDARAUTO() so there are no gaps.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 15. Basic Total Sales measure - SUM
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-15', 'choice', 'model-data', true,
$$Votre modèle Power BI contient trois tables : Sales, Date et Product. Sales est reliée à Date et à Product par des relations plusieurs-à-un, et contient une colonne Total Sales Amount.

Vous devez créer une mesure Total Sales utilisable dans les visuels pour agréger Total Sales Amount par produit ou par date. Quelle expression devez-vous utiliser ?$$,
$$You have a Power BI data model that contains three tables: Sales, Date and Product. Sales is related to Date and Product by many-to-one relationships, and contains a column named Total Sales Amount.

You need to create a measure named Total Sales that can be used in visuals to aggregate Total Sales Amount by product or by date. What should you use?$$,
$$["Total Sales = ALL ( 'Sales'[Total Sales Amount] )","Total Sales = CALCULATE ( [Total Sales] )","Total Sales = SUM ( 'Sales'[Total Sales Amount] )","Total Sales = MAX ( 'Sales'[Total Sales Amount] )"]$$::jsonb,
$$["Total Sales = ALL ( 'Sales'[Total Sales Amount] )","Total Sales = CALCULATE ( [Total Sales] )","Total Sales = SUM ( 'Sales'[Total Sales Amount] )","Total Sales = MAX ( 'Sales'[Total Sales Amount] )"]$$::jsonb,
'{2}',
$$SUM additionne Total Sales Amount dans le contexte de filtre de chaque cellule du visuel : grâce aux relations, le total se répartit automatiquement par produit ou par date. ALL renvoie une table et ignore les filtres, ce n'est pas une agrégation. CALCULATE([Total Sales]) dans la mesure Total Sales est une référence circulaire. MAX renvoie la plus grande vente, pas le total.$$,
$$SUM adds up Total Sales Amount in the filter context of each cell of the visual: thanks to the relationships, the total splits automatically by product or by date. ALL returns a table and ignores filters; it isn't an aggregation. CALCULATE([Total Sales]) inside the Total Sales measure is a circular reference. MAX returns the largest sale, not the total.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 16. Explicit measure replacing an implicit Sum (2 answers)
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-16', 'choice', 'model-data', true,
$$Votre rapport Power BI contient un histogramme des ventes par mois. Il est alimenté par la colonne Sales[SalesAmt], ajoutée au visuel avec la synthèse Somme.

Vous devez remplacer ce champ par une mesure explicite qui renvoie le même résultat. Quelles sont les deux mesures possibles ?$$,
$$You have a Power BI report that contains a bar chart showing sales by month. It is populated by the Sales[SalesAmt] column, added to the visual with the Sum summarization.

You need to replace the field with an explicit measure that returns the same result. Which two measures can you use?$$,
$$["Sales Amount = COUNT ( Sales[SalesAmt] )","Sales Amount = SUMX ( Sales, Sales[SalesAmt] )","Sales Amount = Sales","Sales Amount = SUM ( Sales[SalesAmt] )","Sales Amount = Sales[SalesAmt]"]$$::jsonb,
$$["Sales Amount = COUNT ( Sales[SalesAmt] )","Sales Amount = SUMX ( Sales, Sales[SalesAmt] )","Sales Amount = Sales","Sales Amount = SUM ( Sales[SalesAmt] )","Sales Amount = Sales[SalesAmt]"]$$::jsonb,
'{1,3}',
$$La synthèse Somme d'un visuel est une mesure implicite équivalente à SUM(Sales[SalesAmt]). SUMX(Sales, Sales[SalesAmt]) parcourt Sales ligne par ligne et additionne la colonne : le résultat est identique. COUNT compte les lignes au lieu d'additionner. Une mesure ne peut pas renvoyer une table (Sales) ni une colonne nue (Sales[SalesAmt]) : il faut une agrégation.$$,
$$A visual's Sum summarization is an implicit measure equivalent to SUM(Sales[SalesAmt]). SUMX(Sales, Sales[SalesAmt]) walks Sales row by row and adds the column up: the result is identical. COUNT counts rows instead of adding. A measure can't return a table (Sales) or a bare column (Sales[SalesAmt]): it needs an aggregation.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 17. Live connection report in another workspace
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-17', 'choice', 'manage-secure', true,
$$Vous avez un espace de travail Power BI nommé Workspace1 qui contient un modèle sémantique utilisé par 10 rapports. Workspace1 est réservé à l'équipe de développement de votre entreprise.

Vous devez empêcher les utilisateurs d'accéder directement au modèle sémantique depuis Workspace1, tout en leur permettant de collaborer sur des rapports qui utilisent ce même modèle. La solution doit demander le moins d'effort d'administration possible. Que devez-vous faire ?$$,
$$You have a Power BI workspace named Workspace1 that contains a semantic model used by 10 reports. Workspace1 is used only by your company's development team.

You need to prevent users from accessing the semantic model directly from Workspace1, while still allowing them to collaborate on reports that use the same semantic model. The solution must minimize administrative effort. What should you do?$$,
$$["Attribuer des licences Power BI Pro aux utilisateurs.","Créer un nouveau rapport dans un nouvel espace de travail, avec une connexion active au modèle sémantique de Workspace1.","Créer une copie du modèle sémantique dans un nouvel espace de travail.","Publier les rapports dans un nouvel espace de travail."]$$::jsonb,
$$["Assign Power BI Pro licenses to the users.","Create a new report in a new workspace that uses a live connection to the semantic model in Workspace1.","Create a copy of the semantic model in a new workspace.","Publish the reports to a new workspace."]$$::jsonb,
'{1}',
$$Un rapport en connexion active (live) utilise le modèle sémantique là où il est publié, sans le copier. Le modèle reste seul dans Workspace1, accessible aux développeurs, et les utilisateurs collaborent sur les rapports dans un autre espace de travail, avec l'autorisation Générer (Build) sur le modèle. Copier le modèle crée une deuxième version à actualiser et à maintenir. Publier les fichiers .pbix ailleurs publie aussi leur propre modèle. Les licences Pro ne changent rien à l'accès au modèle.$$,
$$A live-connection report uses the semantic model where it is published, without copying it. The model stays alone in Workspace1, available to developers, and users collaborate on reports in another workspace, with Build permission on the model. Copying the model creates a second version to refresh and maintain. Publishing the .pbix files elsewhere also publishes their own model. Pro licenses change nothing about access to the model.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 18. Security group for RLS membership
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-18', 'choice', 'manage-secure', true,
$$Vous avez un espace de travail Power BI nommé WS1. Vous y publiez un modèle sémantique Model1 qui contient un rôle de sécurité au niveau des lignes (RLS) nommé RLS1.

Vous devez ajouter des membres à RLS1 au moyen d'un groupe de sécurité (et non d'un groupe de distribution de messagerie). Que devez-vous utiliser ?$$,
$$You have a Power BI workspace named WS1. You publish a semantic model named Model1 to WS1. Model1 contains a row-level security (RLS) role named RLS1.

You need to add members to RLS1 by using a security group (not an e-mail distribution group). What should you use?$$,
$$["Un groupe de sécurité Active Directory Domain Services","Une liste de distribution","Un groupe Microsoft 365","Un groupe de sécurité Microsoft Entra"]$$::jsonb,
$$["An Active Directory Domain Services security group","A distribution list","A Microsoft 365 group","A Microsoft Entra security group"]$$::jsonb,
'{3}',
$$Les membres d'un rôle RLS sont choisis dans l'annuaire Microsoft Entra ID : le groupe de sécurité à utiliser est un groupe de sécurité Microsoft Entra. Un groupe Active Directory local (AD DS) n'est visible dans Power BI qu'une fois synchronisé vers Entra ID, où il devient justement un groupe de sécurité Entra. Les groupes de distribution sont acceptés par RLS, mais l'énoncé les exclut. Les groupes Microsoft 365 ne sont pas pris en charge pour les rôles RLS.$$,
$$RLS role members are picked from the Microsoft Entra ID directory: the security group to use is a Microsoft Entra security group. An on-premises Active Directory (AD DS) group only shows up in Power BI once synced to Entra ID, where it becomes an Entra security group. Distribution groups are accepted by RLS, but the question rules them out. Microsoft 365 groups aren't supported for RLS roles.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;

-- 19. Static RLS role Region = "North"
insert into public.quiz_questions
  (certification_id, position, source_ref, type, domain, exam_only,
   question, question_en, options, options_en, correct_indexes, explanation, explanation_en)
select c.id,
  (select coalesce(max(position), 0) + 1 from public.quiz_questions where certification_id = c.id),
  'power-bi-extra-19', 'choice', 'manage-secure', true,
$$Vous avez un modèle sémantique Power BI nommé Dataset1 qui contient une table Sales avec les colonnes Region, SalesAmount et Date.

Vous devez restreindre l'accès à la table Sales pour que tous les utilisateurs ne voient que les lignes où Region vaut « North ». Que devez-vous faire ?$$,
$$You have a Power BI semantic model named Dataset1 that contains a Sales table with the columns Region, SalesAmount and Date.

You need to restrict access to the Sales table so that all users can only see rows where Region is set to "North". What should you do?$$,
$$["Créer un rôle dans Power BI Desktop avec l'expression de filtre DAX Sales[Region] = \"North\".","Appliquer un filtre sur la colonne Region dans le visuel du rapport.","Créer un rôle qui filtre Sales[Region] à partir de la fonction USERNAME().","Partager le rapport uniquement avec les utilisateurs de la région North."]$$::jsonb,
$$["Create a role in Power BI Desktop with the DAX filter expression Sales[Region] = \"North\".","Apply a filter to the Region column in the report visual.","Create a role that filters Sales[Region] based on the USERNAME() function.","Share the report only with the users in the North region."]$$::jsonb,
'{0}',
$$La sécurité au niveau des lignes (RLS) filtre les données dans le modèle lui-même : un rôle avec le filtre Sales[Region] = "North", auquel on affecte les utilisateurs dans le service, garantit qu'ils ne voient que ces lignes, quel que soit le rapport. Un filtre de visuel n'est pas une sécurité : il peut être retiré et ne protège pas le modèle. USERNAME() sert au RLS dynamique, quand chaque utilisateur doit voir des lignes différentes ; ici, tout le monde voit la même région. Partager le rapport limite qui y accède, pas les lignes visibles.$$,
$$Row-level security (RLS) filters data in the model itself: a role with the Sales[Region] = "North" filter, with users assigned to it in the service, ensures they only see those rows, whatever the report. A visual filter isn't security: it can be removed and doesn't protect the model. USERNAME() is for dynamic RLS, when each user must see different rows; here everyone sees the same region. Sharing the report limits who can open it, not which rows are visible.$$
from public.certifications c where c.slug = 'power-bi'
on conflict (source_ref) do nothing;
