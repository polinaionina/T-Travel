FROM maven:3.9-eclipse-temurin-25 AS build

WORKDIR /workspace

COPY . .

ARG MODULE
RUN mvn -pl ${MODULE} -am clean package -DskipTests

FROM eclipse-temurin:25-jre

WORKDIR /app

ARG MODULE
COPY --from=build /workspace/${MODULE}/target/*.jar app.jar

EXPOSE 8081 8082 8083 8085

ENTRYPOINT ["java", "-jar", "app.jar"]