trigger OrderTrigger on Order (before update) {

    OrderService.validateOrder(Trigger.new);

    OrderService.assignTransporter(Trigger.new);

}