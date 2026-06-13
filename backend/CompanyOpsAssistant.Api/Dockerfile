# ==========================================
# Production Multi-Stage Dockerfile for ASP.NET Core 9.0
# Project: CompanyOpsAssistant.Api
# ==========================================

# Stage 1: SDK Build Environment
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Copy project file first to leverage Docker caching for restore
COPY ["CompanyOpsAssistant.Api.csproj", "./"]
RUN dotnet restore "CompanyOpsAssistant.Api.csproj"

# Copy everything else and compile the app
COPY . .
RUN dotnet build "CompanyOpsAssistant.Api.csproj" -c Release -o /app/build

# Stage 2: Publish optimized binaries
FROM build AS publish
RUN dotnet publish "CompanyOpsAssistant.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Stage 3: Lightweight ASP.NET Core 9.0 Runtime
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app

# Expose standard production ports
EXPOSE 8080
EXPOSE 80

# Copy published binaries from build pipeline
COPY --from=publish /app/publish .

# Set container execution parameters
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production

ENTRYPOINT ["dotnet", "CompanyOpsAssistant.Api.dll"]
