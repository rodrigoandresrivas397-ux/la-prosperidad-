FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY modulo-java/pom.xml ./pom.xml
COPY modulo-java/src ./src

RUN mvn clean package -DskipTests

FROM tomcat:10.1-jdk21-temurin

RUN rm -rf /usr/local/tomcat/webapps/*

COPY --from=build /app/target/LaProsperidadWeb.war /usr/local/tomcat/webapps/ROOT.war

CMD ["sh", "-c", "sed -i 's/port=\"8080\"/port=\"'${PORT:-8080}'\"/' /usr/local/tomcat/conf/server.xml && catalina.sh run"]
