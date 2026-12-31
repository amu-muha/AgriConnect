SET NAMES utf8mb4;
INSERT INTO regions (region_id,name_en,name_am) VALUES (1,'Oromia','ኦሮሚያ');
INSERT INTO zones (zone_id,region_id,name_en,name_am) VALUES (1,1,'East Shewa','ምሥራቅ ሸዋ');
INSERT INTO woredas (woreda_id,zone_id,name_en,name_am) VALUES (1,1,'Ada''a','አዳዓ');
INSERT INTO categories (category_id,name_en,name_am) VALUES (1,'Teff','ጤፍ'),(2,'Maize','በቆሎ');
INSERT INTO units (unit_code,name_en,name_am) VALUES ('kg','Kilogram','ኪሎግራም'),('quintal','Quintal','ኩንታል'),('ton','Ton','ቶን'),('piece','Piece','ፍሬ');
INSERT INTO users (user_id,full_name,phone,email,password_hash,ussd_pin_hash,role,status,region_id,zone_id,woreda_id) VALUES
(1,'Test Admin','+251911000001','admin@test.com','$2b$10$bdm2Sc3nQROFXBEmrys07uX1fimFM0AAX9WY7lfglqe981HA22rwS',NULL,'admin','verified',1,1,1),
(2,'Test Producer','+251911000002','producer@test.com','$2b$10$bdm2Sc3nQROFXBEmrys07uX1fimFM0AAX9WY7lfglqe981HA22rwS','$2b$10$u6FoJK/OZwgE3b9LP047meKqjeJlXdUSqnra.dx3zUTalMAekqCbm','producer','verified',1,1,1),
(3,'Test Buyer','+251911000003','buyer@test.com','$2b$10$bdm2Sc3nQROFXBEmrys07uX1fimFM0AAX9WY7lfglqe981HA22rwS','$2b$10$u6FoJK/OZwgE3b9LP047meKqjeJlXdUSqnra.dx3zUTalMAekqCbm','buyer','verified',1,1,1),
(4,'Pending Producer','+251911000004','pending@test.com','$2b$10$bdm2Sc3nQROFXBEmrys07uX1fimFM0AAX9WY7lfglqe981HA22rwS','$2b$10$u6FoJK/OZwgE3b9LP047meKqjeJlXdUSqnra.dx3zUTalMAekqCbm','producer','pending',1,1,1);
INSERT INTO listings (listing_id,producer_id,category_id,quantity,unit_code,grade,expected_price,available_from,available_until,region_id,zone_id,woreda_id,location_text,status) VALUES
(1,2,1,20,'quintal','A',9000,'2027-01-01','2027-12-31',1,1,1,'Bishoftu','active'),
(2,2,2,30,'quintal','B',3500,'2027-01-01','2027-12-31',1,1,1,'Bishoftu','active');
INSERT INTO market_prices VALUES (1,1,1,'Bishoftu',9200,'quintal','2026-12-28','Demo data',1);
INSERT INTO offers (offer_id,listing_id,buyer_id,created_by,quantity,price,proposed_date,status,ref_code) VALUES
(1,1,3,3,5,8800,'2027-01-15','offered','AB12CD'),
(2,2,3,3,10,3400,'2027-01-10','accepted','EF34GH');
INSERT INTO transactions (transaction_id,offer_id) VALUES (1,2);
INSERT INTO delivery_arrangements (delivery_id,transaction_id,method,delivery_location,planned_date,status,updated_by) VALUES (1,1,'pickup','Bishoftu market','2027-01-10','planned',2);
