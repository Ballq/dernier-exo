trigger OrderTrigger on Order (before insert, before update) {

    List<Order> ordersToValidate = new List<Order>();

    for (Order ord : Trigger.new) {

        // CAS 1 : nouvelle commande
        // On calcule directement les transporteurs
        // à partir du pays sélectionné lors de la création.
        if (Trigger.isInsert) {

            if (ord.Delivery_Country__c != null) {

                OrderService.assignTransporter(
                    new List<Order>{ ord }
                );

            }

        }

        // CAS 2 : modification d'une commande existante
        if (Trigger.isUpdate) {

            Order oldOrd = Trigger.oldMap.get(ord.Id);

            // Recalcule les transporteurs si le pays change
            if (
                ord.Delivery_Country__c != oldOrd.Delivery_Country__c ||
                ord.AccountId != oldOrd.AccountId
            ) {

                OrderService.assignTransporter(
                    new List<Order>{ ord }
                );

            }

            // Vérifie le nombre de produits lors du passage à Activated
            if (
                ord.Status == 'Activated' &&
                oldOrd.Status != 'Activated'
            ) {

                ordersToValidate.add(ord);

            }

        }

    }

    // Valide les commandes qui viennent d'être activées
    if (!ordersToValidate.isEmpty()) {

        OrderService.validateOrder(
            ordersToValidate
        );

    }

}