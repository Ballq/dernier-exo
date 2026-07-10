public with sharing class OrderService {

    // Validation des commande
    public static void validateOrder(List<Order> orders) {

        for (Order currentOrder : orders) {

            // Calcul du nombre total de produit de la commande
            Decimal totalProducts = getTotalProducts(currentOrder.Id);

            Account customer = AccountSelector.getAccountById(currentOrder.AccountId);

            if (customer == null) {
                return;
            }

            if (customer.Customer_Type__c == 'Particulier' && totalProducts < 3) {
                currentOrder.addError('Une commande particulière doit contenir au minimum 3 produits.');
            }

            if (customer.Customer_Type__c == 'Professionnel' && totalProducts < 5) {
                currentOrder.addError('Une commande professionnelle doit contenir au minimum 5 produits.');
            }

        }

    }

    // Selection auto du transporteur
    public static void assignTransporter(List<Order> orders) {

        for (Order currentOrder : orders) {

            List<Tarif_de_livraison__c> transporters =
                TransporterSelector.getAvailableTransporters(currentOrder.Delivery_Country__c);

            Tarif_de_livraison__c cheapestTransporter = null;
            Tarif_de_livraison__c fastestTransporter = null;

            for (Tarif_de_livraison__c transporter : transporters) {

                                // Recherche du transporteur le moins cher
                if (cheapestTransporter == null) {

                    cheapestTransporter = transporter;

                } else if (transporter.Price__c < cheapestTransporter.Price__c) {

                    cheapestTransporter = transporter;

                }

                // Recherche du transporteur le plus rapide
                if (fastestTransporter == null) {

                    fastestTransporter = transporter;

                } else if (transporter.Delivery_Delay__c < fastestTransporter.Delivery_Delay__c) {

                    fastestTransporter = transporter;

                }

            }

            if (cheapestTransporter != null) {
                currentOrder.Cheapest_Transporter__c = cheapestTransporter.Transporteur__c;
                currentOrder.Selected_Transporter__c = cheapestTransporter.Transporteur__c;
            }

            if (fastestTransporter != null) {
                currentOrder.Fastest_Transporter__c = fastestTransporter.Transporteur__c;
            }

        }

    }
    
    // Compte la quantité totale de produits d'une commande
    private static Decimal getTotalProducts(Id orderId) {

        Decimal total = 0;

        for (OrderItem item : [
            SELECT Quantity
            FROM OrderItem
            WHERE OrderId = :orderId
        ]) {
            total += item.Quantity;
        }

        return total;
    }

    // Création d'une livraison
    @AuraEnabled
    public static void launchDelivery(Id orderId, Id transporterId) {

        Livraison__c delivery = new Livraison__c();

        delivery.Commande__c = orderId;
        delivery.Transporteur__c = transporterId;
        delivery.Statut__c = 'En cours';
        delivery.Date_estime__c = Date.today().addDays(2);

        insert delivery;

        Order ord = new Order(
            Id = orderId,
            Selected_Transporter__c = transporterId
        );

        update ord;
    }

    // Info affichées dans le LWC
    @AuraEnabled(cacheable=true)
    public static Order getOrderInformations(Id orderId) {

        return [
            SELECT Id,
                   Delivery_Country__c,
                   Account.Name,
                   Account.Customer_Type__c,
                   Cheapest_Transporter__c,
                   Cheapest_Transporter__r.Name,
                   Fastest_Transporter__c,
                   Fastest_Transporter__r.Name,
                   Selected_Transporter__c
            FROM Order
            WHERE Id = :orderId
        ];
    }
}