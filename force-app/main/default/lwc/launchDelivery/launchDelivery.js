import { LightningElement, api, wire } from 'lwc';

import getOrderInformations from '@salesforce/apex/OrderService.getOrderInformations';
import launchDelivery from '@salesforce/apex/OrderService.launchDelivery';

import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class LaunchDelivery extends LightningElement {

    @api recordId;

    connectedCallback() {
        console.log('RecordId = ' + this.recordId);
    }

    order;
    selectedTransporter;

    @wire(getOrderInformations, { orderId: '$recordId' })
    wiredOrder({ data }) {

        if (data) {
            this.order = data;
            this.selectedTransporter = data.Selected_Transporter__c;
        }

    }

    get accountName() {
        return this.order?.Account.Name;
    }

    get customerType() {
        return this.order?.Account.Customer_Type__c;
    }

    get country() {
        return this.order?.Delivery_Country__c;
    }

    get cheapest() {
        return this.order?.Cheapest_Transporter__r?.Name;
    }

    get fastest() {
        return this.order?.Fastest_Transporter__r?.Name;
    }

    get transporters() {

    if (!this.order) {
        return [];
    }

    return [

        {
            label: this.cheapest,
            value: this.order.Cheapest_Transporter__c
        },

        {
            label: this.fastest,
            value: this.order.Fastest_Transporter__c
        }

    ];

}

    handleChange(event) {
        this.selectedTransporter = event.detail.value;
    }

    launchDelivery() {

        launchDelivery({
            orderId: this.recordId,
            transporterId: this.selectedTransporter
        })

        .then(() => {

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Succès',
                    message: 'Livraison créée avec succès.',
                    variant: 'success'
                })
            );

        });

    }

}