FROM eclipse-temurin:17-jre-jammy AS jre
FROM python:3.12-slim-bookworm
COPY --from=jre /opt/java/openjdk /opt/java/openjdk
ENV PATH="/opt/java/openjdk/bin:$PATH" TACITIQ_MODELS=/opt/models HOME=/tmp
WORKDIR /app
COPY requirements.txt .
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 libgomp1 fonts-dejavu-core fontconfig && rm -rf /var/lib/apt/lists/* && pip install --no-cache-dir -r requirements.txt
COPY target/release/models/ /opt/models/
COPY audit/setup_models.py .
RUN python setup_models.py && python -c "from rapidocr_onnxruntime import RapidOCR; RapidOCR(); import tokenizers" && mkdir -p /data/uploads && chown 10001:10001 /data/uploads
COPY target/release/app.jar .
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
