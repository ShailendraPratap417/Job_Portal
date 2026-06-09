@echo off
setlocal
set MVNW_REPOURL=https://repo.maven.apache.org/maven2
set MVNW_VERSION=3.9.6
set MVNW_JAR=\"%~dp0\.mvn\wrapper\maven-wrapper.jar\"
if not exist %MVNW_JAR% (
  echo Downloading Maven Wrapper...
  powershell -Command "(New-Object System.Net.WebClient).DownloadFile('%MVNW_REPOURL%/org/apache/maven/wrapper/maven-wrapper/%MVNW_VERSION%/maven-wrapper-%MVNW_VERSION%.jar', %MVNW_JAR%)"
)
set MVN_CMD=java -jar %MVNW_JAR% %*
%MVN_CMD%
endlocal
