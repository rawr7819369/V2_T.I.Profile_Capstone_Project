-- Read-only inspection queries. These do not modify the database.

-- See whether profile/document department values are labels, codes, or mixed.
SELECT
    source,
    department_value,
    count(*) AS row_count
FROM (
    SELECT 'profiles.department' AS source, department AS department_value
    FROM public.profiles
    UNION ALL
    SELECT 'documents.department_id', department_id
    FROM public.documents
    UNION ALL
    SELECT 'departments.name', name
    FROM public.departments
    UNION ALL
    SELECT 'departments.code', code
    FROM public.departments
) AS department_values
GROUP BY source, department_value
ORDER BY source, row_count DESC, department_value;

-- Compare each profile's stored value with the department's canonical name/code.
SELECT
    p.id AS profile_id,
    p.role,
    p.department AS profile_department,
    d.id AS department_id,
    d.name AS department_name,
    d.code AS department_code
FROM public.profiles AS p
LEFT JOIN public.departments AS d
    ON lower(trim(p.department)) IN (lower(trim(d.name)), lower(trim(d.code)))
ORDER BY p.role, p.department, p.id;
