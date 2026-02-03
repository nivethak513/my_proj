INSERT INTO patients (id, first_name, last_name, gender, phone, email, created_at)
VALUES (gen_random_uuid(), 'Bruce', 'Wayne', 'Male', '999888777', 'bruce@wayne.com', now());
