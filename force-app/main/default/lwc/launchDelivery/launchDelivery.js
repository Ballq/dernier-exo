import { LightningElement, api, wire } from 'lwc';

import getOrderInformations from '@salesforce/apex/OrderService.getOrderInformations';
import getAvailableTransporters from '@salesforce/apex/OrderService.getAvailableTransporters';
import getDeliveries from '@salesforce/apex/OrderService.getDeliveries';
import getOrderProducts from '@salesforce/apex/OrderService.getOrderProducts';
import launchDelivery from '@salesforce/apex/OrderService.launchDelivery';
import updateOrderItems from '@salesforce/apex/OrderService.updateOrderItems';
import getAvailableProducts from '@salesforce/apex/OrderService.getAvailableProducts';
import addProductToOrder from '@salesforce/apex/OrderService.addProductToOrder';
import deleteOrderItem from '@salesforce/apex/OrderService.deleteOrderItem';

import hasLaunchDeliveryPermission from '@salesforce/customPermission/Launch_Delivery';

import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

export default class LaunchDelivery extends LightningElement {

    @api recordId;

    hasLaunchDeliveryPermission = hasLaunchDeliveryPermission;    

    order;
    selectedTransporter;

    transporters = [];
    deliveries = [];
    products = [];

    availableProducts = [];
    selectedProduct;
    selectedQuantity = 1;

    draftValues = [];

    wiredOrderResult;
    wiredDeliveriesResult;
    wiredProductsResult;

    columns = [
        {
            label: 'Produit',
            fieldName: 'name',
            type: 'text'
        },
        {
            label: 'Quantité',
            fieldName: 'quantity',
            type: 'number',
            editable: true
        },
        {
            label: 'Prix (€)',
            fieldName: 'price',
            type: 'currency'
        },
        {
            type: 'button',
            typeAttributes: {
                label: 'Supprimer',
                name: 'delete',
                title: 'Supprimer le produit',
                variant: 'destructive'
            }
        }
    ];

    // Récupère les informations de la commande
       @wire(getOrderInformations, { orderId: '$recordId' })
    wiredOrder(result) {

        this.wiredOrderResult = result;

        console.log(
            'RESULTAT COMPLET GET ORDER :',
            JSON.stringify(result)
        );

        if (result.data) {

            console.log(
                'ORDER DATA :',
                JSON.stringify(result.data)
            );

            this.order = result.data;

            this.selectedTransporter =
                result.data.Selected_Transporter__c;

        }

        if (result.error) {

            console.error(
                'ERREUR GET ORDER :',
                JSON.stringify(result.error)
            );

        }

    }

    // Récupère les transporteurs disponibles
    @wire(getAvailableTransporters, { orderId: '$recordId' })
    wiredTransporters({ data, error }) {

        if (data) {

            this.transporters = data.map(item => {

                return {
                    label: `${item.Transporteur__r.Name} - ${item.Price__c} € - ${item.Delivery_Delay__c} jour(s)`,
                    value: item.Transporteur__c
                };

            });

        }

        if (error) {

            console.error(
                'Erreur récupération transporteurs :',
                error
            );

        }

    }
    
    // Récupère les produits disponibles
    @wire(getAvailableProducts)
    wiredAvailableProducts({ data, error }) {

        if (data) {

            this.availableProducts = data.map(item => {

                return {
                    label: `${item.Product2.Name} - ${item.UnitPrice} €`,
                    value: item.Id
                };

            });

        }

        if (error) {
            console.error('Erreur récupération produits disponibles :', error);
        }

    }

        // Supprime un produit de la commande
    handleRowAction(event) {

        const actionName = event.detail.action.name;
        const row = event.detail.row;

        if (actionName !== 'delete') {
            return;
        }

        deleteOrderItem({
            orderItemId: row.id
        })

        .then(() => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Succès',
                    message: 'Produit supprimé de la commande.',
                    variant: 'success'
                })
            );

            return refreshApex(
                this.wiredProductsResult
            );

        })

        .catch(error => {

            console.error(
                'Erreur suppression produit :',
                error
            );

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Erreur',
                    message: this.getErrorMessage(error),
                    variant: 'error'
                })
            );

        });

    }

    // Récupère les produits déjà présents dans la commande
    @wire(getOrderProducts, { orderId: '$recordId' })
    wiredProducts(result) {

        this.wiredProductsResult = result;

        if (result.data) {

            this.products = result.data.map(item => {

                return {
                    id: item.Id,
                    name: item.Product2.Name,
                    quantity: item.Quantity,
                    price: item.UnitPrice
                };

            });

        }

        if (result.error) {
            console.error('Erreur récupération produits commande :', result.error);
        }

    }

    // Récupère l'historique des livraisons
    @wire(getDeliveries, { orderId: '$recordId' })
    wiredDeliveries(result) {

        this.wiredDeliveriesResult = result;

        if (result.data) {
            this.deliveries = result.data;
        }

        if (result.error) {
            console.error('Erreur récupération livraisons :', result.error);
        }

    }

    // Retourne le nom du compte
    get accountName() {
        return this.order?.Account?.Name;
    }

    // Retourne le type de client
    get customerType() {
        return this.order?.Account?.Customer_Type__c;
    }

    // Retourne le pays de livraison
    get country() {
        return this.order?.Delivery_Country__c;
    }

    // Retourne le transporteur le moins cher
    get cheapest() {
        return this.order?.Cheapest_Transporter__r?.Name;
    }

    // Retourne le transporteur le plus rapide
    get fastest() {
        return this.order?.Fastest_Transporter__r?.Name;
    }

    // Modifie le transporteur sélectionné
    handleChange(event) {
        this.selectedTransporter = event.detail.value;
    }

    // Modifie le produit sélectionné
    handleProductChange(event) {
        this.selectedProduct = event.detail.value;
    }

    // Modifie la quantité du produit
    handleQuantityChange(event) {
        this.selectedQuantity = event.detail.value;
    }

    // Ajoute un produit à la commande
    addProduct() {

        if (!this.selectedProduct) {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Erreur',
                    message: 'Sélectionnez un produit.',
                    variant: 'error'
                })
            );

            return;
        }

        if (!this.selectedQuantity || this.selectedQuantity <= 0) {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Erreur',
                    message: 'La quantité doit être supérieure à zéro.',
                    variant: 'error'
                })
            );

            return;
        }

        addProductToOrder({
            orderId: this.recordId,
            pricebookEntryId: this.selectedProduct,
            quantity: Number(this.selectedQuantity)
        })

        .then(() => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Succès',
                    message: 'Produit ajouté à la commande.',
                    variant: 'success'
                })
            );

            this.selectedProduct = null;
            this.selectedQuantity = 1;

            return refreshApex(this.wiredProductsResult);

        })

        .catch(error => {

            console.error(
                'Erreur ajout produit :',
                error
            );

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Erreur',
                    message: this.getErrorMessage(error),
                    variant: 'error'
                })
            );

        });

    }

    // Enregistre les modifications de quantité
    handleSave(event) {

        const updatedFields = event.detail.draftValues.map(item => {

            return {
                Id: item.id,
                Quantity: Number(item.quantity)
            };

        });

        updateOrderItems({
            items: updatedFields
        })

        .then(() => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Succès',
                    message: 'Produits mis à jour.',
                    variant: 'success'
                })
            );

            this.draftValues = [];

            return refreshApex(this.wiredProductsResult);

        })

        .catch(error => {

            console.error('Erreur modification produits :', error);

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Erreur',
                    message: this.getErrorMessage(error),
                    variant: 'error'
                })
            );

        });

    }

    // Lance une livraison pour la commande
    launchDelivery() {

        if (!this.selectedTransporter) {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Erreur',
                    message: 'Sélectionnez un transporteur.',
                    variant: 'error'
                })
            );

            return;
        }

        launchDelivery({
            orderId: this.recordId,
            transporterId: this.selectedTransporter
        })

        .then(() => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Succès',
                    message: 'Livraison créée.',
                    variant: 'success'
                })
            );

            return Promise.all([
                refreshApex(this.wiredDeliveriesResult),
                refreshApex(this.wiredOrderResult)
            ]);

        })

        .catch(error => {

            console.error('Erreur lancement livraison :', error);

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Erreur',
                    message: this.getErrorMessage(error),
                    variant: 'error'
                })
            );

        });

    }

    // Retourne un message d'erreur lisible
    getErrorMessage(error) {

        if (error?.body?.message) {
            return error.body.message;
        }

        if (error?.message) {
            return error.message;
        }

        return 'Une erreur inconnue est survenue.';

    }

}