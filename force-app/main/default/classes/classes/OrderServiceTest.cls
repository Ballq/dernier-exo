@IsTest
private class OrderServiceTest {

    @IsTest
    static void testAssignTransporter() {

        // Compte client
        Account account = new Account(
            Name = 'Client Test',
            Customer_Type__c = 'Particulier'
        );
        insert account;

        // Récupération du Standard Price Book
        Id standardPricebookId = Test.getStandardPricebookId();

        // Produit
        Product2 product = new Product2(
            Name = 'Produit Test',
            IsActive = true
        );
        insert product;

        // Prix du produit
        PricebookEntry pbe = new PricebookEntry(
            Pricebook2Id = standardPricebookId,
            Product2Id = product.Id,
            UnitPrice = 100,
            IsActive = true
        );
        insert pbe;

        // Transporteur le moins cher
        Transporteur__c transporter1 = new Transporteur__c(
            Name = 'DHL',
            Customer_Type__c = 'Les deux'
        );
        insert transporter1;

        // Transporteur le plus rapide
        Transporteur__c transporter2 = new Transporteur__c(
            Name = 'UPS',
            Customer_Type__c = 'Les deux'
        );
        insert transporter2;

        // Tarif DHL
        insert new Tarif_de_livraison__c(
            Country__c = 'France',
            Price__c = 10,
            Delivery_Delay__c = 2,
            Transporteur__c = transporter1.Id
        );

        // Tarif UPS
        insert new Tarif_de_livraison__c(
            Country__c = 'France',
            Price__c = 20,
            Delivery_Delay__c = 1,
            Transporteur__c = transporter2.Id
        );

        // Commande
        Order orderTest = new Order(
            Name = 'Commande Test',
            AccountId = account.Id,
            EffectiveDate = Date.today(),
            Status = 'Draft',
            Pricebook2Id = standardPricebookId,
            Delivery_Country__c = 'France'
        );
        insert orderTest;

        // Trois produits pour respecter la règle métier
        List<OrderItem> items = new List<OrderItem>();

        items.add(new OrderItem(
            OrderId = orderTest.Id,
            PricebookEntryId = pbe.Id,
            Quantity = 1,
            UnitPrice = 100
        ));

        items.add(new OrderItem(
            OrderId = orderTest.Id,
            PricebookEntryId = pbe.Id,
            Quantity = 1,
            UnitPrice = 100
        ));

        items.add(new OrderItem(
            OrderId = orderTest.Id,
            PricebookEntryId = pbe.Id,
            Quantity = 1,
            UnitPrice = 100
        ));

        insert items;

        Test.startTest();

        orderTest.Description = 'Test';
        update orderTest;

        Test.stopTest();

        Order result = [
            SELECT Cheapest_Transporter__c,
                   Fastest_Transporter__c,
                   Selected_Transporter__c
            FROM Order
            WHERE Id = :orderTest.Id
        ];

        System.assertEquals(
            transporter1.Id,
            result.Cheapest_Transporter__c
        );

        System.assertEquals(
            transporter2.Id,
            result.Fastest_Transporter__c
        );

        System.assertEquals(
            transporter1.Id,
            result.Selected_Transporter__c
        );

    }

}