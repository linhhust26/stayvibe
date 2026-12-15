FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp package -Dmaven.test.skip=true

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S stayvibe && adduser -S -G stayvibe stayvibe
COPY --from=build /build/target/stayvibe-backend-0.1.0-SNAPSHOT.jar /app/app.jar
USER stayvibe
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
