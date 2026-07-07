@IsTest
private class TransporterSelectorTest {

    @IsTest
    static void testGetAvailableTransporters() {

        // Creation transporteur
        Transporteur__c transporter = new Transporteur__c(
            Name = 'DHL',
            Customer_Type__c = 'Les deux'
        );

        insert transporter;

        // Creation tarif
        Tarif_de_livraison__c price = new Tarif_de_livraison__c(
            Country__c = 'France',
            Price__c = 10,
            Delivery_Delay__c = 2,
            Transporteur__c = transporter.Id
        );

        insert price;

        Test.startTest();

        List<Tarif_de_livraison__c> result =
            TransporterSelector.getAvailableTransporters('France');

        Test.stopTest();

        System.assertEquals(1, result.size());
        System.assertEquals('France', result[0].Country__c);
        System.assertEquals(10, result[0].Price__c);
    }

}