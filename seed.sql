INSERT INTO boutiques(code, nom, adresse, telephone)
VALUES ('BTQ-01','Boutique Centre','Adresse principale','')
ON CONFLICT (code) DO NOTHING;

INSERT INTO plan_comptable(numero_compte,intitule,classe,type_compte,lettrable) VALUES
('401','Fournisseurs',4,'PASSIF',TRUE), ('411','Clients',4,'ACTIF',TRUE),
('443','TVA collectee',4,'PASSIF',FALSE), ('44566','TVA deductible',4,'ACTIF',FALSE),
('571','Caisse boutique',5,'ACTIF',FALSE), ('701','Ventes de marchandises',7,'PRODUIT',FALSE),
('607','Achats de marchandises',6,'CHARGE',FALSE), ('37','Stocks de marchandises',3,'ACTIF',FALSE)
ON CONFLICT(numero_compte) DO NOTHING;

INSERT INTO journaux_comptables(code_journal,libelle,type_journal) VALUES
('VE','Journal des ventes','VENTES'), ('AC','Journal des achats','ACHATS'),
('CA','Journal de caisse','CAISSE'), ('BQ','Journal de banque','BANQUE'),
('OD','Operations diverses','OD')
ON CONFLICT(code_journal) DO NOTHING;
