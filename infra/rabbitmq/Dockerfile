# syntax=docker/dockerfile:1.6
# RabbitMQ 3.13 + Management UI + plugin Delayed Message Exchange (dùng cho booking.expiration.queue).
# Phiên bản plugin phải khớp dòng phiên bản RabbitMQ (3.13.x <-> plugin v3.13.0).
FROM rabbitmq:3.13.7-management

ARG DELAYED_EXCHANGE_VERSION=3.13.0
ADD --chmod=644 \
    https://github.com/rabbitmq/rabbitmq-delayed-message-exchange/releases/download/v${DELAYED_EXCHANGE_VERSION}/rabbitmq_delayed_message_exchange-${DELAYED_EXCHANGE_VERSION}.ez \
    /opt/rabbitmq/plugins/

RUN rabbitmq-plugins enable --offline rabbitmq_delayed_message_exchange rabbitmq_stomp
