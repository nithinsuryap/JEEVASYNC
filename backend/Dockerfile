FROM maven:3.9.9-eclipse-temurin-24 AS build

WORKDIR /workspace
COPY pom.xml .
COPY src ./src
RUN mvn -B package

FROM eclipse-temurin:24-jre

RUN apt-get update \
    && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-eng \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --create-home app

ENV TESSERACT_EXECUTABLE=/usr/bin/tesseract \
    TESSERACT_LANGUAGE=eng \
    TESSDATA_PREFIX=/usr/share/tesseract-ocr/5/tessdata

WORKDIR /app
COPY --from=build --chown=10001:10001 /workspace/target/jeevasync-backend-0.0.1-SNAPSHOT.jar /app/jeevasync.jar

USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/jeevasync.jar"]
