-- Snowflake questions checked against docs.snowflake.com: five wrong answers
-- (21, 30, 39, 45, 64) and five texts made accurate (1, 129, 154, 173, 203).

-- Question 1
update public.quiz_questions set
  explanation = 'Une scoped URL donne un accès temporaire à un fichier d''un stage, sans accorder de privilèges sur le stage. C''est aussi le type d''URL prévu pour fournir des fichiers à d''autres comptes via un partage. Les file URLs exigent des privilèges sur le stage. Les pre-signed URLs fonctionnent aussi avec un stage interne, mais toute personne qui possède le lien peut ouvrir le fichier jusqu''à son expiration, ce qui est moins sécurisé.',
  explanation_en = 'A scoped URL gives temporary access to a staged file without granting privileges on the stage. It is also the URL type meant for providing files to other accounts through a share. File URLs require privileges on the stage. Pre-signed URLs also work with an internal stage, but anyone holding the link can open the file until it expires, which is less secure.'
where id = '685de7b5-280b-45ce-b0db-00ef97ab452d';

-- Question 21
update public.quiz_questions set
  correct_indexes = '{3}',
  explanation = 'Pour utiliser un secret dans une fonction, le rôle doit avoir le privilège READ sur ce secret, ainsi que USAGE sur le schéma qui le contient et sur l''intégration. USAGE sur le secret ne suffit pas : ce privilège sert au rôle qui crée l''intégration. Il n''est pas nécessaire de recréer le secret ni d''en changer le propriétaire.',
  explanation_en = 'To use a secret in a function, the role needs the READ privilege on that secret, along with USAGE on the schema that contains it and on the integration. USAGE on the secret is not enough: that privilege is for the role that creates the integration. There is no need to recreate the secret or change its owner.'
where id = '654c7317-634e-4447-983f-059c29e786bf';

-- Question 30
update public.quiz_questions set
  correct_indexes = '{2,4}',
  explanation = 'Snowflake recommande d''extraire dans des colonnes relationnelles séparées les dates et timestamps stockés sous forme de chaînes, les nombres contenus dans des chaînes et les tableaux : le pruning est meilleur et le stockage réduit. Dans une colonne VARIANT, ces valeurs ralentissent les requêtes et prennent plus de place. Les nombres natifs ne posent pas ce problème.',
  explanation_en = 'Snowflake recommends extracting dates and timestamps stored as strings, numbers within strings, and arrays into separate relational columns: pruning is better and storage is lower. In a VARIANT column, these values slow queries down and take more space. Native numbers do not have this problem.'
where id = 'e9df1b4a-4de6-4966-9b8d-1bcd6aeb3f01';

-- Question 39
update public.quiz_questions set
  correct_indexes = '{0,2}',
  explanation = 'Pour chaque micro-partition, Snowflake conserve la plage de valeurs de chaque colonne, le nombre de valeurs distinctes et des propriétés supplémentaires utilisées pour l''optimisation. Ces métadonnées permettent d''écarter les micro-partitions inutiles à une requête (pruning).',
  explanation_en = 'For each micro-partition, Snowflake keeps the range of values for each column, the number of distinct values, and additional properties used for optimization. This metadata makes it possible to skip the micro-partitions a query does not need (pruning).'
where id = '11a857c6-00ca-4597-a7ff-d1d15811d40c';

-- Question 45
update public.quiz_questions set
  correct_indexes = '{3}',
  explanation = 'Un warehouse qui était suspendu démarre avec un cache local (SSD) vide : la première requête lit les données depuis le stockage distant et remplit ce cache. La seconde profite des données en cache, donc elle est plus rapide. Le warehouse ne copie jamais toutes les données : il lit seulement les micro-partitions utiles à la requête.',
  explanation_en = 'A warehouse that was suspended starts with an empty local (SSD) cache: the first query reads data from remote storage and fills that cache. The second one benefits from the cached data, so it is faster. The warehouse never copies all the data: it only reads the micro-partitions the query needs.'
where id = '0ba23e55-a826-47c9-a2c0-24c15ac0b9e9';

-- Question 64
update public.quiz_questions set
  correct_indexes = '{2}',
  explanation = 'Les ML Functions incluent Top Insights, qui analyse les facteurs expliquant l''évolution d''un indicateur : la fonction repère les segments (département, région, produit) qui ont le plus contribué à une baisse de revenus. AI_EXTRACT extrait des informations depuis du texte ou des documents, sans analyser l''évolution d''un indicateur. Snowpark est un framework de développement et Snowpipe sert à l''ingestion continue de données.',
  explanation_en = 'ML Functions include Top Insights, which analyzes what drives a change in a metric: it finds the segments (department, region, product) that contributed most to a revenue shortfall. AI_EXTRACT pulls information out of text or documents, without analyzing how a metric changes. Snowpark is a developer framework and Snowpipe is for continuous data ingestion.'
where id = 'e9e21c62-5592-4053-a229-82cb668bbeb7';

-- Question 129
update public.quiz_questions set
  question = 'Vous avez besoin d''un plan de reprise après sinistre, avec réplication des données et bascule possible vers un compte secondaire dans une autre région. Que devez-vous configurer ?',
  question_en = 'You need a disaster recovery plan, with data replication and the ability to fail over to a secondary account in another region. What should you configure?',
  explanation = 'Un groupe de réplication avec failover (failover group) réplique les objets vers un compte secondaire, avec des rafraîchissements qui peuvent être planifiés. En cas de panne, la bascule se déclenche depuis le compte secondaire avec ALTER FAILOVER GROUP … PRIMARY.',
  explanation_en = 'A replication group with failover (failover group) replicates objects to a secondary account, with refreshes that can be scheduled. In an outage, failover is triggered from the secondary account with ALTER FAILOVER GROUP … PRIMARY.'
where id = 'a6b566c9-47b1-4163-ab7e-16823d70c702';

-- Question 154
update public.quiz_questions set
  question = 'Des capteurs IoT envoient 1000 événements par seconde et les données doivent être interrogeables en quelques secondes. Le chargement de fichiers depuis un stage est trop lent. Que devez-vous utiliser ?',
  question_en = 'IoT sensors send 1000 events per second and the data must be queryable within seconds. Loading files from a stage is too slow. What should you use?',
  explanation = 'Snowpipe Streaming ingère les lignes directement, sans passer par des fichiers dans un stage. Les données deviennent interrogeables en quelques secondes (à partir de 5 secondes environ), contre une minute ou plus avec Snowpipe basé sur des fichiers.',
  explanation_en = 'Snowpipe Streaming ingests rows directly, without staging files first. The data becomes queryable within seconds (from about 5 seconds), compared with a minute or more for file-based Snowpipe.'
where id = '132bcd9a-fa94-4872-9d5d-c9cde8e893ab';

-- Question 173
update public.quiz_questions set
  explanation = 'Snowpipe charge automatiquement des fichiers dès leur dépôt, via du compute serverless. Snowpipe Streaming ingère des lignes en continu avec une latence de quelques secondes. Le bulk loading (COPY INTO) charge en masse via un warehouse virtuel. Une External Table interroge des fichiers sans les charger dans Snowflake.',
  explanation_en = 'Snowpipe automatically loads files as soon as they arrive, using serverless compute. Snowpipe Streaming ingests rows continuously with latency of a few seconds. Bulk loading (COPY INTO) loads in bulk via a virtual warehouse. An External Table queries files without loading them into Snowflake.',
  pool = '["Chargement automatique de fichiers dès leur dépôt, compute serverless", "Ingestion continue ligne par ligne, latence de quelques secondes", "Chargement en masse via un warehouse virtuel actif", "Interroge des fichiers sans les charger dans Snowflake"]'::jsonb,
  pool_en = '["Automatic file loading on arrival, serverless compute", "Continuous row-by-row ingestion, latency of a few seconds", "Bulk loading via an active virtual warehouse", "Queries files without loading them into Snowflake"]'::jsonb
where id = '338f9f6d-38d9-48d0-897a-4508662c21e6';

-- Question 203
update public.quiz_questions set
  question = 'Les commerciaux ne doivent voir dans la table SALES que les lignes de leur région. La table REGION_MAPPING associe chaque rôle à une région. Complétez les commandes :

CREATE ROW ACCESS POLICY region_policy
  AS (sales_region VARCHAR) ①
  -> EXISTS (SELECT 1 FROM region_mapping m
             WHERE m.role_name = CURRENT_ROLE() AND m.region = sales_region);

ALTER TABLE sales ② region_policy ③ (region);',
  question_en = 'Sales reps must only see their own region''s rows in the SALES table. The REGION_MAPPING table maps each role to a region. Complete the commands:

CREATE ROW ACCESS POLICY region_policy
  AS (sales_region VARCHAR) ①
  -> EXISTS (SELECT 1 FROM region_mapping m
             WHERE m.role_name = CURRENT_ROLE() AND m.region = sales_region);

ALTER TABLE sales ② region_policy ③ (region);'
where id = '484921d6-7d94-4e0c-99dc-0414cf1043e0';

-- Question 50 (VALIDATE, not COPY_HISTORY)
update public.quiz_questions set correct_indexes='{1}', explanation='VALIDATE renvoie toutes les erreurs rencontrées lors d''une exécution passée de COPY INTO <table>, la dernière avec JOB_ID => ''_last''. COPY_HISTORY ne donne que la première erreur de chaque fichier.', explanation_en='VALIDATE returns all the errors met during a past COPY INTO <table> execution, the last one with JOB_ID => ''_last''. COPY_HISTORY only gives the first error of each file.' where id='4380c466-ca48-48ec-a265-174a3c3c7eb8';
