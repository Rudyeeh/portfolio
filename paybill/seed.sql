CREATE DATABASE paybill_sample;
USE paybill_sample;
CREATE TABLE employees(id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(60), office VARCHAR(30), basic INT, tax INT, other INT);
INSERT INTO employees(name,office,basic,tax,other)
SELECT CONCAT(firstname,' ',surname), unit, 28000+500*FLOOR(RAND()*80), 500*FLOOR(RAND()*7), 100*FLOOR(RAND()*8)
FROM (SELECT 'Mira' firstname UNION SELECT 'Ravi' UNION SELECT 'Asha' UNION SELECT 'Kabir' UNION SELECT 'Nila' UNION SELECT 'Dev') a
CROSS JOIN (SELECT 'Joshi' surname,'Central' unit UNION SELECT 'Shah','West' UNION SELECT 'Rao','East') b;
SELECT JSON_ARRAYAGG(JSON_OBJECT('id',id,'name',name,'office',office,'basic',basic,'tax',tax,'other',other)) FROM employees;
