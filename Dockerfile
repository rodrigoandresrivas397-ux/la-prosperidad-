FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY modulo-java/pom.xml ./pom.xml
COPY modulo-java/src ./src

RUN mvn clean package -DskipTests

FROM tomcat:10.1-jdk21-temurin

RUN rm -rf /usr/local/tomcat/webapps/*

COPY --from=build /app/target/LaProsperidadWeb.war /usr/local/tomcat/webapps/ROOT.war

CMD ["sh", "-c", "sed -i 's/<Server port=\"8005\" shutdown=\"SHUTDOWN\">/<Server port=\"-1\" shutdown=\"SHUTDOWN\">/' /usr/local/tomcat/conf/server.xml && sed -i 's/port=\"8080\"/port=\"'${PORT:-10000}'\"/' /usr/local/tomcat/conf/server.xml && catalina.sh run"]
