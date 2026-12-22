-- Free PL-300 question "reduce the size of the model... auto date/time is
-- enabled... which two actions": the stored answer was A + C (relationship +
-- marked Date table) while its own explanation said the size saving comes from
-- disabling auto date/time. Disabling it (B) is what removes the hidden date
-- tables; a marked Date table (C) keeps the month/quarter analysis. The
-- relationship (A) is needed but does not reduce size. Correct answer: B + C.
-- The question is public (/questions/power-bi), so it has to be right.
update quiz_questions
set correct_indexes = array[1, 2],
    explanation = $$L'option auto date/heure crée une table de dates cachée pour chaque colonne de date du modèle, ce qui le gonfle. La désactiver (B) supprime ces tables cachées : c'est ce qui réduit la taille du modèle. Pour garder l'analyse par mois et par trimestre, on crée une seule table Date partagée et on la marque comme table de dates (C). La relier à Sales sera nécessaire ensuite, mais cette relation ne réduit pas la taille du modèle.$$,
    explanation_en = $$The auto date/time option creates a hidden date table for every date column in the model, which bloats it. Disabling it (B) removes those hidden tables, which is what reduces the model size. To keep the analysis by month and quarter, you create a single shared Date table and mark it as a date table (C). Relating it to Sales is needed afterwards, but that relationship does not reduce the model size.$$
where id = 'cded3441-c592-4b3e-bbe0-720a12f17d8c'
  and correct_indexes = array[0, 2];
