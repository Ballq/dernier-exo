import { LightningElement } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class LaunchDelivery extends LightningElement {

    launchDelivery() {

        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Succès',
                message: 'La livraison a été lancée.',
                variant: 'success'
            })
        );

    }

}